/* motion.js — what moves in the studio, on top of the camera in studio.js.
   Always: people look around, type or stroll, plants and trees sway, room signs
   swing a little, birds circle the building.
   On arriving in a room: its things hop in a wave from left to right, its sign
   swings, the laptop opens at the desk, confetti falls in the awards room.
   Never runs for visitors who ask for reduced motion (studio.js checks). */
(function () {
  'use strict';
  window.StudioMotion = function (W) {
    var scene = W.scene, HOP = .55, SPREAD = .7;
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

    /* ---------------------------------------------- what each room can hop */
    var rooms = {}, box = new THREE.Box3(), size = new THREE.Vector3();
    Object.keys(W.rooms).forEach(function (key) {
      var items = [];
      W.rooms[key].children.forEach(function (o) {
        if (o.isLight || o.userData.sign) return;
        box.setFromObject(o).getSize(size);
        if (size.x > 2.8 || size.y > 2.2) return;      // walls, shelves and stages stay put
        items.push({ o: o, y: o.position.y, wait: clamp((o.position.x + 4.5) / 9, 0, 1) * SPREAD });
      });
      rooms[key] = { items: items, at: -1 };
    });

    /* ---------------------------------------------- confetti (awards room) */
    var N = 70, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .18), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
    var bits = [], dummy = new THREE.Object3D(), col = new THREE.Color(), PAL = ['#F07A2B', '#4C6FFF', '#F2C14E', '#E86F8C', '#7FB673', '#9B7BEA'];
    for (var i = 0; i < N; i++) {
      bits.push({ x: (Math.random() - .5) * 6.4, z: -3.8 + Math.random() * 4.6, y: 3.4 + Math.random() * 2.4, v: 1.1 + Math.random() * .9, s: Math.random() * 6 });
      conf.setColorAt(i, col.set(PAL[i % PAL.length]));
    }
    conf.visible = false; conf.frustumCulled = false; W.rooms.trophy.add(conf);
    function confetti(age) {
      conf.visible = age >= 0 && age < 5;
      if (!conf.visible) return;
      bits.forEach(function (b, n) {
        var y = b.y - age * b.v;
        dummy.position.set(b.x + Math.sin(age * 2 + b.s) * .25, Math.max(.06, y), b.z);
        dummy.rotation.set(y > .06 ? age * 4 + b.s : Math.PI / 2, age * 2 + b.s, 0);
        dummy.scale.setScalar(clamp(5 - age, 0, 1));
        dummy.updateMatrix(); conf.setMatrixAt(n, dummy.matrix);
      });
      conf.instanceMatrix.needsUpdate = true;
    }

    /* ---------------------------------------------- birds outside */
    var birds = [], wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.16, 0, 0, .16, .7, 0, .04], 3));
    var birdMat = new THREE.MeshBasicMaterial({ color: '#4B5563', side: THREE.DoubleSide });
    for (i = 0; i < 6; i++) {
      var g = new THREE.Group(), l = new THREE.Mesh(wing, birdMat), r = new THREE.Mesh(wing, birdMat);
      l.scale.x = -1; g.add(l, r); scene.add(g);
      birds.push({ g: g, l: l, r: r, a: i * .22 + (i % 2) * 2.6, rad: 15 + (i % 3) * 2.2, y: 11 + (i % 3) * 1.3 });
    }

    var now = null, lidT = 0, stamp = {};
    function enter(key, t) { if (rooms[key]) { rooms[key].at = t; stamp[key] = t; } }

    function walk(p, t, dt) {
      var u = p.userData, w = u.walk, goal = w.dir > 0 ? w.to : w.from, head = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2, going = 0;
      if (w.axis === 'z') head = w.dir > 0 ? 0 : Math.PI;
      if (w.rest > 0) { w.rest -= dt; head = w.face != null ? w.face : head; if (w.rest <= 0) w.dir *= -1; }
      else {
        var left = goal - p.position[w.axis], step = Math.sign(left) * Math.min(Math.abs(left), w.speed * dt);
        p.position[w.axis] += step; going = 1;
        if (Math.abs(left) < .02) w.rest = 1.6 + Math.random() * 2;
      }
      var d = Math.atan2(Math.sin(head - p.rotation.y), Math.cos(head - p.rotation.y));
      p.rotation.y += d * Math.min(1, dt * 6);
      u.gait = (u.gait || 0) + (going - (u.gait || 0)) * Math.min(1, dt * 7);
      var s = Math.sin(t * 7 * w.speed + u.bob) * .55 * u.gait;
      u.legL.rotation.x = s; u.legR.rotation.x = -s; u.legL.position.z = -s * .22; u.legR.position.z = s * .22;
      u.armL.rotation.x = -s * .8; u.armR.rotation.x = s * .8;
    }

    function update(t, dt, key) {
      dt = Math.min(dt, .06);
      if (key !== now) { now = key; enter(key, t); }

      Object.keys(rooms).forEach(function (k) {
        var rm = rooms[k]; if (rm.at < 0) return;
        var age = t - rm.at, done = age > SPREAD + HOP;
        rm.items.forEach(function (it) {
          var q = clamp((age - it.wait) / HOP, 0, 1);
          // up, down, and one small bounce
          it.o.position.y = it.y + (done ? 0 : Math.abs(Math.sin(q * Math.PI * 2)) * (q < .5 ? .3 : .09));
        });
        if (done) rm.at = -1;
      });

      W.signs.forEach(function (s, n) {
        var age = stamp[s.key] == null ? 9 : t - stamp[s.key];
        s.g.rotation.z = Math.sin(t * 1.3 + n) * .012 + Math.sin(age * 6) * .16 * Math.exp(-age * 1.5);
      });
      W.plants.forEach(function (p, n) { p.rotation.z = Math.sin(t * 1.4 + n * 1.7) * .035; p.rotation.x = Math.cos(t * 1.1 + n) * .02; });
      W.trees.forEach(function (p, n) { p.rotation.z = Math.sin(t * .9 + n * 1.3) * .022; });

      W.people.forEach(function (p, n) {
        var u = p.userData;
        u.head.rotation.y = Math.sin(t * .55 + u.bob) * .45 + Math.sin(t * .23 + u.bob * 2) * .2;
        if (u.walk) walk(p, t, dt);
        else if (u.seated && u.types) { u.armL.rotation.x = -.95 + Math.sin(t * 11 + n) * .1; u.armR.rotation.x = -.95 + Math.sin(t * 9.4 + n * 2) * .1; }
        else if (!u.seated && !u.waves) { u.armL.rotation.z = .12 + Math.sin(t * 1.6 + u.bob) * .05; u.armR.rotation.z = -.12 - Math.sin(t * 1.6 + u.bob) * .05; }
      });

      // the laptop is closed until the visitor sits down at the desk
      lidT += ((key === 'desk' ? 1 : 0) - lidT) * Math.min(1, dt * 3);
      W.lid.rotation.x = 1.45 + (-.22 - 1.45) * lidT;

      confetti(stamp.trophy == null ? -1 : t - stamp.trophy - .4);

      birds.forEach(function (b) {
        var a = b.a + t * .16, f = Math.sin(t * 7 + b.a * 9) * .55;
        b.g.position.set(Math.cos(a) * b.rad, b.y + Math.sin(t * .7 + b.a) * .6, Math.sin(a) * b.rad);
        b.g.rotation.y = -a; b.l.rotation.z = -f; b.r.rotation.z = f;
        b.g.visible = key === 'outside';
      });

      // the piece under the pointer in the portfolio room steps forward
      W.works.forEach(function (w) {
        var want = W.hover === w ? 1.07 : 1, frame = w.mesh.parent, s = frame.scale.x + (want - frame.scale.x) * Math.min(1, dt * 10);
        frame.scale.setScalar(s);
      });
    }
    return { update: update };
  };
})();
