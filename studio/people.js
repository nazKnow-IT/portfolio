/* people.js — the people of the 3D studio, in the studio's own soft style:
   a round head with sculpted hair and a friendly face, a smooth body in real
   clothes, rounded arms and legs that swing from the joint.
   StudioPeople.make({ who: 'mirza' | number, seated, cap }) -> THREE.Group facing +z. */
(function () {
  'use strict';
  var LOOKS = {
    mirza: { skin: '#CC9A71', hair: '#1B1613', style: 'quiff', top: 'suit', color: '#232B3E', pants: '#1E2536', shoes: '#15161A', glasses: '#7D828A', stubble: true, brow: 1.25 },
    0: { skin: '#EBC09B', hair: '#4A2F1E', style: 'short', top: 'hoodie', color: '#EC6A1E', pants: '#3F5F8F', shoes: '#F7F4EF' },
    1: { skin: '#C9946B', hair: '#3F6497', style: 'hijab', top: 'baju', color: '#7FA3D1', pants: '#7FA3D1', shoes: '#3A322D' },
    2: { skin: '#8E5F3F', hair: '#1A1512', style: 'curly', top: 'stripe', color: '#F2C14E', pants: '#3F4757', shoes: '#C2402F' },
    3: { skin: '#F0C9A8', hair: '#7A4526', style: 'long', top: 'jacket', color: '#5C9C7A', pants: '#333C4C', shoes: '#5A3E2E' },
    4: { skin: '#BB855D', hair: '#211A16', style: 'short', top: 'shirt', color: '#D0564A', pants: '#8A7354', shoes: '#3B2C22' },
    5: { skin: '#DBA981', hair: '#E98BA2', style: 'hijab', top: 'baju', color: '#F1E4D3', pants: '#E6D5BF', shoes: '#8A6653' },
    6: { skin: '#CE9C74', hair: '#2A211A', style: 'cap', top: 'tee', color: '#5FB3B3', pants: '#2E3948', shoes: '#F7F4EF' }
  };
  var COUNT = 7, ORANGE = '#EC6A1E', WHITE = '#FBF9F5', TAU = Math.PI * 2;

  function shade(c, k) {
    return '#' + [1, 3, 5].map(function (i) { var v = Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  }

  /* ------------------------------------------------ many small shapes -> one mesh, coloured per corner */
  var CACHE = {}, plain = null;
  function Part() { this.list = []; }
  Part.prototype.add = function (geo, color, x, y, z, sx, sy, sz, rx, ry, rz) {
    var o = new THREE.Object3D(); o.position.set(x || 0, y || 0, z || 0); o.scale.set(sx || 1, sy || sx || 1, sz || sx || 1); o.rotation.set(rx || 0, ry || 0, rz || 0); o.updateMatrix();
    var g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(o.matrix);
    this.list.push([g, new THREE.Color(color).convertSRGBToLinear()]); return this;
  };
  Part.prototype.geo = function () {
    var n = 0, k = 0; this.list.forEach(function (p) { n += p[0].attributes.position.count; });
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    this.list.forEach(function (p) {
      P.set(p[0].attributes.position.array, k * 3); N.set(p[0].attributes.normal.array, k * 3);
      for (var i = 0, c = p[0].attributes.position.count; i < c; i++, k++) { C[k * 3] = p[1].r; C[k * 3 + 1] = p[1].g; C[k * 3 + 2] = p[1].b; }
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
  };
  function put(parent, geo, m, x, y, z) {
    var o = new THREE.Mesh(geo, m || (plain = plain || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide })));
    o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  }
  function texture(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: .7 });
  }
  var BALL = new THREE.SphereGeometry(1, 20, 14);
  function dome(theta) { return new THREE.SphereGeometry(1, 32, 14, 0, TAU, 0, theta); }

  /* ------------------------------------------------ head */
  var HR = .3, HEAD = new THREE.SphereGeometry(HR, 40, 28);
  function face(L) {
    return texture(1024, 512, function (g, w, h) {
      g.fillStyle = L.skin; g.fillRect(0, 0, w, h);
      var cx = 256, cy = 262;                                    // straight ahead on a sphere
      if (L.stubble) {
        var s = g.createRadialGradient(cx, cy + 92, 10, cx, cy + 92, 112);
        s.addColorStop(0, shade(L.skin, .74)); s.addColorStop(.6, shade(L.skin, .86)); s.addColorStop(1, L.skin);
        g.save(); g.globalAlpha = .55; g.fillStyle = s; g.beginPath(); g.ellipse(cx, cy + 92, 108, 62, 0, 0, TAU); g.fill(); g.restore();
      }
      g.fillStyle = 'rgba(226,96,72,.2)'; [-92, 92].forEach(function (x) { g.beginPath(); g.ellipse(cx + x, cy + 42, 26, 17, 0, 0, TAU); g.fill(); });
      [-56, 56].forEach(function (x) {
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(cx + x, cy, 22, 25, 0, 0, TAU); g.fill();
        g.fillStyle = '#2A1B13'; g.beginPath(); g.ellipse(cx + x - Math.sign(x) * 3, cy + 1, 15, 20, 0, 0, TAU); g.fill();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(cx + x + 3, cy - 8, 5.5, 0, TAU); g.fill();
        g.strokeStyle = L.style === 'hijab' ? '#33231A' : shade(L.hair, .95); g.lineCap = 'round'; g.lineWidth = 8 * (L.brow || 1);
        g.beginPath(); g.moveTo(cx + x - 25, cy - 40 + (x > 0 ? -4 : 2)); g.quadraticCurveTo(cx + x, cy - 53, cx + x + 25, cy - 40 + (x > 0 ? 2 : -4)); g.stroke();
      });
      g.strokeStyle = shade(L.skin, .5); g.lineWidth = 6.5; g.beginPath(); g.moveTo(cx - 40, cy + 70); g.quadraticCurveTo(cx, cy + 108, cx + 40, cy + 70); g.stroke();
      if (L.style === 'hijab') { g.strokeStyle = '#B5574F'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 26, cy + 75); g.quadraticCurveTo(cx, cy + 96, cx + 26, cy + 75); g.stroke(); }
    });
  }
  function headParts(L, gradCap) {
    var p = new Part(), h = L.hair, hi = shade(h, 1.45), mid = shade(h, 1.2), R = HR;
    p.add(BALL, shade(L.skin, .95), 0, -.045, R * .985, .036, .034, .03);                                // nose
    if (L.style !== 'hijab') [-1, 1].forEach(function (s) { p.add(BALL, shade(L.skin, .93), s * R * .985, -.03, -.01, .035, .062, .048); });
    function cover(theta, tilt, r, sx) { p.add(dome(theta), h, 0, .012, -.012, (r || R * 1.06) * (sx || 1), r || R * 1.06, r || R * 1.06, tilt); }
    function tuft(x, y, z, a, b, c, col, rx, ry, rz) { p.add(BALL, col || h, x, y, z, a, b, c, rx, ry, rz); }
    function lock(pts, r, col) {                                // a strand of hair, fat in the middle and thin at the ends
      var c = new THREE.CatmullRomCurve3(pts.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })), n = 18, m = 10, g = new THREE.TubeGeometry(c, n, r, m, false), P = g.attributes.position;
      for (var i = 0; i <= n; i++) { var o = c.getPointAt(i / n), k = Math.pow(Math.sin(Math.PI * (.06 + .93 * i / n)), .5); for (var j = 0; j <= m; j++) { var v = i * (m + 1) + j; P.setXYZ(v, o.x + (P.getX(v) - o.x) * k, o.y + (P.getY(v) - o.y) * k, o.z + (P.getZ(v) - o.z) * k); } }
      g.computeVertexNormals(); p.add(g, col, 0, 0, 0);
    }
    if (gradCap) {
      cover(Math.PI * .52, -.42);
      p.add(new THREE.CylinderGeometry(.285, .3, .13, 32), '#22262D', 0, .2, -.02, 1, 1, 1, -.06);
      p.add(new THREE.BoxGeometry(.72, .03, .72), '#22262D', 0, .285, -.02, 1, 1, 1, -.06, Math.PI / 4);
      p.add(BALL, ORANGE, 0, .305, -.02, .03); p.add(new THREE.CylinderGeometry(.012, .012, .34, 8), ORANGE, .17, .31, .13, 1, 1, 1, Math.PI / 2, 0, -.92);
      p.add(new THREE.CylinderGeometry(.018, .035, .16, 10), ORANGE, .3, .215, .24);
    } else if (L.style === 'quiff') {                           // thick, brushed up and to one side
      cover(Math.PI * .54, -.72);
      tuft(0, -.01, -.1, .285, .22, .215, h); tuft(.01, .22, -.01, .235, .115, .22, h);
      // locks: up from the hairline, then swept back and to one side
      [-.19, -.13, -.065, 0, .065, .13, .19].forEach(function (x, n) {
        var up = .025 * Math.cos((x - .03) * 8), z = Math.sqrt(.1 - x * x) - .1;
        lock([[x - .05, .185 - x * x * .9, z + .02], [x + .005, .265 + up, z + .055], [x + .06, .335 + up - Math.abs(x) * .25, z - .07], [x * .95 + .06, .315 - Math.abs(x) * .3, z - .24], [x * .75 + .05, .2 - Math.abs(x) * .2, z - .39]], .056 + (n % 2) * .006, [h, mid, hi][n % 3]);
      });
      [-1, 1].forEach(function (s) {                            // sides, combed back
        lock([[s * .215, .15, .13], [s * .243, .175, .05], [s * .24, .16, -.07], [s * .18, .1, -.2]], .045, mid);
        lock([[s * .255, .08, .1], [s * .272, .095, .03], [s * .267, .08, -.09], [s * .2, .02, -.2]], .036, h);
        tuft(s * .282, .025, .06, .022, .07, .035, h);
      });
    } else if (L.style === 'short') {
      cover(Math.PI * .53, -.62);
      tuft(-.1, .235, .16, .16, .06, .1, mid, -.5, 0, .3); tuft(.1, .24, .155, .14, .055, .1, h, -.5, 0, -.35); tuft(0, .29, .02, .2, .045, .2, h);
      [-1, 1].forEach(function (s) { tuft(s * .268, .06, .03, .045, .09, .07, h); }); tuft(0, -.02, -.23, .2, .15, .09, h);
    } else if (L.style === 'curly') {
      cover(Math.PI * .53, -.62);
      for (var i = 0; i < 34; i++) {                             // curls spread evenly over the top of the head
        var y = 1 - i / 34 * 1.05, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, z = Math.sin(a) * r;
        if (z > .62 && y < .62) continue;
        tuft(Math.cos(a) * r * .3, .03 + y * .29, z * .29 - .015, .072 + (i % 3) * .008, null, null, i % 3 ? h : hi);
      }
    } else if (L.style === 'long') {
      cover(Math.PI * .53, -.62);
      tuft(-.12, .23, .15, .17, .065, .1, mid, -.5, 0, .45); tuft(.13, .225, .15, .13, .06, .1, h, -.5, 0, -.5);
      tuft(0, -.12, -.2, .26, .34, .13, h); [-1, 1].forEach(function (s) { tuft(s * .26, -.12, -.03, .06, .27, .11, mid, 0, 0, s * .08); });
    } else if (L.style === 'hijab') {
      p.add(new THREE.SphereGeometry(1, 36, 24, 0, TAU, .86, Math.PI - .86), h, 0, 0, -.012, R * 1.09, R * 1.11, R * 1.1, 0).list[p.list.length - 1][0].rotateX(Math.PI / 2);
      p.add(new THREE.TorusGeometry(.243, .026, 10, 40), mid, 0, .005, .212, 1, 1.02, 1);
      p.add(new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI * .5), h, 0, -.47, .005, .31, .3, .25);   // falls over the shoulders
      tuft(.07, -.31, .17, .1, .05, .06, mid, 0, 0, .5);
    } else if (L.style === 'cap') {
      cover(Math.PI * .56, -.6);
      p.add(dome(Math.PI * .5), ORANGE, 0, .075, -.01, R * 1.1, R * .95, R * 1.1, -.12);
      p.add(new THREE.CylinderGeometry(1, 1, 1, 32, 1), shade(ORANGE, .86), 0, .115, .25, .22, .026, .2, .14); p.add(BALL, shade(ORANGE, .86), 0, .357, -.045, .03, .018, .03);
    }
    if (L.glasses) {
      [-1, 1].forEach(function (s) {
        p.add(new THREE.TorusGeometry(.082, .0085, 8, 32), L.glasses, s * .1, -.012, .295, 1.08, .92, 1, 0, s * .2);
        // the arm of the glasses, from the rim back to the ear
        [[.235, .2225, .16, .57], [.291, .075, .18, .185]].forEach(function (a) { var arm = new THREE.CylinderGeometry(.007, .007, a[2], 6); arm.rotateX(Math.PI / 2); p.add(arm, L.glasses, s * a[0], .012, a[1], 1, 1, 1, 0, -s * a[3]); });
      });
      p.add(new THREE.CylinderGeometry(.008, .008, .05, 6), L.glasses, 0, 0, .31, 1, 1, 1, 0, 0, Math.PI / 2);
    }
    return p;
  }

  /* ------------------------------------------------ body: one smooth shape with its clothes drawn on */
  var BODY = (function () {
    var pts = [[0, 0], [.17, 0], [.215, .03], [.225, .1], [.222, .22], [.238, .4], [.255, .54], [.256, .63], [.222, .705], [.13, .75], [.075, .77], [0, .77]];
    var curve = new THREE.SplineCurve(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); })), list = curve.getPoints(44).map(function (v) { return new THREE.Vector2(Math.max(0, v.x), v.y); });
    var g = new THREE.LatheGeometry(list, 40); g.rotateY(Math.PI); g.scale(1, 1, .78);
    var P = g.attributes.position, uv = g.attributes.uv; for (var i = 0; i < P.count; i++) uv.setY(i, P.getY(i) / .77);   // even rows, whatever the curve
    g.computeVertexNormals(); return g;
  })();
  function cloth(L) {
    return texture(1024, 512, function (g, w, h) {              // front is the middle, 512; bottom row is the hem
      var c = L.color, dk = shade(c, .8), lt = shade(c, 1.28), F = 512;
      function poly(col, pts) { g.fillStyle = col; g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](F + p[0], p[1]); }); g.closePath(); g.fill(); }
      function dot(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(F + x, y, r, 0, TAU); g.fill(); }
      function line(col, lw, pts) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](F + p[0], p[1]); }); g.stroke(); }
      g.fillStyle = c; g.fillRect(0, 0, w, h);
      if (L.top === 'suit') {
        poly(WHITE, [[-100, 0], [100, 0], [0, 280]]); poly('#15171E', [[-30, 40], [30, 40], [18, 88], [-18, 88]]); poly('#15171E', [[-16, 88], [16, 88], [27, 235], [0, 285], [-27, 235]]); line('#333846', 4, [[-18, 89], [18, 89]]);
        poly(shade(c, 1.35), [[-125, 0], [-72, 0], [4, 270], [-12, 292], [-112, 152], [-84, 138], [-122, 112]]); poly(shade(c, 1.35), [[125, 0], [72, 0], [-4, 270], [12, 292], [112, 152], [84, 138], [122, 112]]);
        line(dk, 4, [[10, 290], [26, 400], [24, 512]]); line(dk, 4, [[-150, 360], [-88, 364]]); line(dk, 4, [[88, 364], [150, 360]]);
        [[-34, 330], [52, 330], [-34, 400], [52, 400]].forEach(function (b) { dot(b[0], b[1], 9, '#C9AE74'); });
        poly(WHITE, [[104, 196], [152, 190], [152, 204], [104, 210]]); line(dk, 4, [[-512, 300], [-512, 512]]); line(dk, 4, [[511, 300], [511, 512]]);
      } else if (L.top === 'hoodie') {
        g.fillStyle = dk; g.fillRect(0, 478, w, 34); poly(shade(c, .9), [[-84, 320], [84, 320], [118, 440], [-118, 440]]); line(dk, 4, [[-84, 320], [-118, 440]]); line(dk, 4, [[84, 320], [118, 440]]);
        line(WHITE, 8, [[-36, 70], [-40, 180]]); line(WHITE, 8, [[36, 70], [40, 170]]);
      } else if (L.top === 'stripe') {
        g.fillStyle = WHITE; for (var y = 110; y < 512; y += 96) g.fillRect(0, y, w, 46);
      } else if (L.top === 'jacket') {
        poly('#F6F0E6', [[-100, 0], [100, 0], [70, 512], [-70, 512]]); line(dk, 10, [[-100, 0], [-70, 512]]); line(dk, 10, [[100, 0], [70, 512]]);
        g.fillStyle = dk; g.fillRect(0, 480, F - 72, 32); g.fillRect(F + 72, 480, F, 32); line(dk, 5, [[-190, 330], [-130, 310]]); line(dk, 5, [[190, 330], [130, 310]]);
      } else if (L.top === 'shirt') {
        poly(WHITE, [[-52, 0], [52, 0], [0, 110]]); line(dk, 5, [[0, 110], [0, 512]]); [150, 240, 330, 420].forEach(function (y) { dot(0, y, 8, WHITE); });
        poly(lt, [[-120, 0], [-48, 0], [0, 110], [-60, 124]]); poly(lt, [[120, 0], [48, 0], [0, 110], [60, 124]]); line(dk, 5, [[70, 220], [150, 220], [150, 300], [110, 316], [70, 300], [70, 220]]);
      } else if (L.top === 'baju') {
        for (var a = 0; a < 11; a++) for (var b = 0; b < 5; b++) { var x = a * 93 + (b % 2) * 46 - F, yy = 160 + b * 84; [0, 1, 2, 3, 4].forEach(function (k) { dot(x + Math.cos(k * 1.257) * 11, yy + Math.sin(k * 1.257) * 11, 7.5, L.hair); }); dot(x, yy, 6, WHITE); }
        g.fillStyle = L.hair; g.fillRect(0, 490, w, 10);
      } else {
        dot(0, 220, 58, WHITE); dot(0, 220, 40, ORANGE); g.fillStyle = dk; g.fillRect(0, 498, w, 14);
      }
    });
  }
  function bodyParts(L) {
    var p = new Part(), c = L.color;
    if (L.style !== 'hijab') p.add(new THREE.CylinderGeometry(.085, .1, .14, 20), shade(L.skin, .9), 0, .78, 0);
    if (L.top === 'suit') {
      [-1, 1].forEach(function (s) { p.add(new THREE.BoxGeometry(.105, .06, .02), WHITE, s * .058, .715, .108, 1, 1, 1, -.35, s * .25, -s * .5); });
    } else if (L.top === 'hoodie') { p.add(new THREE.TorusGeometry(.135, .05, 12, 28), shade(c, .86), 0, .735, -.02, 1, 1, .9, Math.PI / 2 - .18); p.add(BALL, shade(c, .86), 0, .68, -.17, .15, .1, .07); }
    else if (L.top === 'jacket') p.add(new THREE.TorusGeometry(.12, .035, 10, 28, 4.6), shade(c, .8), 0, .745, -.01, 1, 1, 1, Math.PI / 2, 0, 2.42);
    else if (L.top !== 'baju' && L.top !== 'shirt') p.add(new THREE.TorusGeometry(.1, .018, 8, 28), shade(c, .8), 0, .752, 0, 1, 1, 1, Math.PI / 2);
    if (L.top === 'baju') p.add(new THREE.CylinderGeometry(.215, .29, .3, 32, 1, true), c, 0, -.08, 0, 1, 1, .82);
    return p;
  }
  function capsule(r, len) { return new THREE.CapsuleGeometry(r, len, 6, 14); }
  function armParts(L, side) {
    var p = new Part(), shortS = L.top === 'tee' || L.top === 'stripe';
    if (shortS) { p.add(capsule(.066, .34), L.skin, 0, -.22, 0); p.add(new THREE.CylinderGeometry(.083, .1, .2, 18), L.color, 0, -.08, 0); p.add(BALL, L.color, 0, 0, 0, .087, .075, .087); if (L.top === 'stripe') p.add(new THREE.CylinderGeometry(.1, .102, .04, 18), WHITE, 0, -.14, 0); }
    else {
      p.add(new THREE.CylinderGeometry(.086, .078, .38, 18), L.color, 0, -.19, 0); p.add(BALL, L.color, 0, 0, 0, .087, .075, .087);
      p.add(new THREE.CylinderGeometry(.08, .08, .035, 18), L.top === 'suit' ? WHITE : shade(L.color, .8), 0, -.39, 0);
    }
    p.add(BALL, L.skin, 0, -.45, .005, .068, .078, .064); p.add(BALL, L.skin, -side * .035, -.43, .05, .026, .042, .026, .4);
    return p;
  }
  function shoe(p, L, y) { p.add(BALL, L.shoes, 0, y, .045, .098, .07, .155); p.add(new THREE.CylinderGeometry(1, 1, 1, 24), shade(L.shoes, L.shoes === '#F7F4EF' ? .86 : .6), 0, y - .05, .045, .1, .028, .155); }
  function legParts(L) { var p = new Part(); p.add(new THREE.CylinderGeometry(.108, .088, .5, 18), L.pants, 0, -.25, 0); p.add(BALL, L.pants, 0, 0, 0, .108); shoe(p, L, -.53); return p; }
  function seatedParts(L) {
    var p = new Part();
    [-.115, .115].forEach(function (x) {
      var q = new Part(); q.add(new THREE.CylinderGeometry(.1, .108, .38, 18), L.pants, 0, .58, .22, 1, 1, 1, Math.PI / 2); q.add(BALL, L.pants, 0, .58, .41, .1); q.add(new THREE.CylinderGeometry(.095, .085, .46, 18), L.pants, 0, .34, .42);
      var s = new Part(); shoe(s, L, .07); s.list.forEach(function (i) { i[0].translate(0, 0, .42); });
      q.list.concat(s.list).forEach(function (i) { i[0].translate(x, 0, 0); p.list.push(i); });
    });
    return p;
  }

  function look(id) {                                           // everything heavy is built once per person type
    if (CACHE[id]) return CACHE[id];
    var L = LOOKS[id];
    return (CACHE[id] = { L: L, face: face(L), cloth: cloth(L), body: bodyParts(L).geo(), armL: armParts(L, -1).geo(), armR: armParts(L, 1).geo() });
  }
  function make(o) {
    var id = o.who == null ? 0 : o.who === 'mirza' ? 'mirza' : o.who % COUNT, K = look(id), L = K.L, g = new THREE.Group(), y = o.seated ? .5 : .55, legL, legR;
    function joint(x, h, geo) { var j = new THREE.Group(); j.position.set(x, h, 0); g.add(j); put(j, geo); return j; }
    if (o.seated) put(g, K.sit || (K.sit = seatedParts(L).geo()));
    else { K.leg = K.leg || legParts(L).geo(); legL = joint(-.115, .6, K.leg); legR = joint(.115, .6, K.leg); }
    var body = put(g, BODY, K.cloth, 0, y, 0); put(body, K.body);
    var armL = joint(-.262, y + .6, K.armL), armR = joint(.262, y + .6, K.armR);
    armL.rotation.z = -.14; armR.rotation.z = .14;
    var head = new THREE.Group(); head.position.y = y + 1.08; g.add(head);
    put(head, HEAD, K.face);
    var key = o.cap ? 'headCap' : 'headHair'; put(head, K[key] || (K[key] = headParts(L, o.cap).geo()));
    g.userData = { armL: armL, armR: armR, legL: legL, legR: legR, head: head, body: body, bodyY: y };
    return g;
  }
  window.StudioPeople = { make: make, COUNT: COUNT };
})();
