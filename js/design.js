/* design.js — builds the Portfolio page (portfolio.html) from window.DESIGN, which
   tools/build-design.py writes from the design/ folder.
   - A section made of named sub-folders (Branding/Luma Clothing/...) becomes
     the dark "Brands" showcase: one wide block per brand with its other views.
   - Every piece from every section also goes on the light "Works" wall,
     with a filter per section.
   - Anything opens in a full-size viewer (arrows, keyboard, swipe). */
(function () {
  'use strict';
  var data = (window.DESIGN && window.DESIGN.sections) || [];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isBrands(s) { return s.groups.length > 1 && s.groups.every(function (g) { return g.title; }); }
  function img(it, cls, lazy) {
    if (it.cut) cls = (cls ? cls + ' ' : '') + 'cut';
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(it.thumb) + '" alt="' + esc(it.title) + '" width="' + it.w + '" height="' + it.h + '"' + (lazy === false ? '' : ' loading="lazy"') + ' decoding="async">';
  }

  var all = [];      // every piece; the viewer walks a list of indexes into it
  function add(it, where) { all.push({ it: it, where: where }); return all.length - 1; }

  var total = 0;
  data.forEach(function (s) { s.groups.forEach(function (g) { total += g.items.length; }); });
  if (!total) { $('#empty').hidden = false; $('#orbit').hidden = true; return; }

  var brandSec = data.filter(isBrands)[0];

  // ---- hero: the first brand's main mark floats inside the golden rings
  var heroIt = brandSec ? brandSec.groups[0].items[0] : data[0].groups[0].items[0];
  $('#orbit').insertAdjacentHTML('beforeend', img(heroIt, '', false));
  $('#count').innerHTML = '<b>' + total + '</b> pieces' + (brandSec ? ' · <b>' + brandSec.groups.length + '</b> brands' : '') +
    ' · <b>' + data.length + '</b> kinds of work';

  // ---- dark brand showcase
  if (brandSec) {
    $('#brands').hidden = false;
    if (brandSec.about) $('#brandsAbout').textContent = brandSec.about;
    $('#brandList').innerHTML = brandSec.groups.map(function (g, n) {
      var ids = g.items.map(function (it) { return add(it, brandSec.title + ' · ' + g.title); });
      g._ids = ids;
      return '<article class="brand">' +
        '<button class="b-main" type="button" data-list="' + ids.join(',') + '" data-at="0" aria-label="Open ' + esc(g.title) + ' full size">' + img(g.items[0]) + '</button>' +
        '<div class="b-txt"><span class="b-big" aria-hidden="true">' + (n < 9 ? '0' : '') + (n + 1) + '</span><span class="b-num">' + (n < 9 ? '0' : '') + (n + 1) + '</span>' +
          '<h3>' + esc(g.title) + '</h3>' +
          (g.about ? '<p>' + esc(g.about) + '</p>' : '') +
          (g.items.length > 1 ? '<div class="b-views">' + g.items.map(function (it, k) {
            return '<button type="button" data-list="' + ids.join(',') + '" data-at="' + k + '" aria-label="' + esc(g.title + ': ' + it.title) + '">' + img(it) + '</button>';
          }).join('') + '<small>' + g.items.length + ' views: ' + g.items.map(function (it) { return esc(it.title); }).join(' · ') + '</small></div>' : '') +
        '</div></article>';
    }).join('');
  }

  // ---- light wall. A brand appears once (its main view; the viewer has the
  // rest), and the sections are dealt out in turn so the wall reads as a mix.
  var queues = data.map(function (s) {
    var q = [];
    s.groups.forEach(function (g) {
      var where = s.title + (g.title ? ' · ' + g.title : '');
      var ids = g._ids || g.items.map(function (it) { return add(it, where); });
      var shown = g._ids ? [0] : g.items.map(function (_, k) { return k; });
      shown.forEach(function (k) {
        var it = g.items[k];
        q.push('<button class="tile" type="button" data-sec="' + esc(s.slug) + '" data-list="' + ids.join(',') + '" data-at="' + k + '" aria-label="Open ' + esc((g.title ? g.title + ': ' : '') + it.title) + '">' +
          img(it, 'loading') + '<span class="tag">' + esc(g._ids ? g.title : (g.title ? g.title + ' · ' : '') + it.title) + '</span></button>');
      });
    });
    s._tiles = q.length;
    return q;
  });
  var wall = [], left = true;
  while (left) {
    left = false;
    queues.forEach(function (q) { if (q.length) { wall.push(q.shift()); left = true; } });
  }
  var tiles = 0; data.forEach(function (s) { tiles += s._tiles; });
  var holder = document.createElement('div');
  holder.innerHTML = wall.join('');
  var tileEls = [].slice.call(holder.children);
  tileEls.forEach(function (t) {
    var im = t.querySelector('img');
    t._ar = (+im.getAttribute('height') || 1) / (+im.getAttribute('width') || 1);
    if (im.complete) im.classList.remove('loading');
    else im.addEventListener('load', function () { im.classList.remove('loading'); });
  });
  var filter = '', cols = [];
  function colCount() { return innerWidth < 760 ? 2 : innerWidth < 1100 ? 3 : innerWidth < 1400 ? 4 : 5; }
  // deal the visible tiles into the shortest column, like a masonry
  function layout() {
    var n = colCount(), w = $('#wall'), h = [];
    w.innerHTML = ''; cols = [];
    for (var i = 0; i < n; i++) { var c = document.createElement('div'); c.className = 'wcol'; w.appendChild(c); cols.push(c); h.push(0); }
    tileEls.forEach(function (t) {
      if (filter && t.getAttribute('data-sec') !== filter) return;
      var k = h.indexOf(Math.min.apply(null, h));
      cols[k].appendChild(t); h[k] += t._ar + 0.12;
      watch(t);
    });
  }
  var lastN = 0;
  addEventListener('resize', function () { if (colCount() !== lastN) { lastN = colCount(); layout(); } });

  if (data.length > 1) {
    $('#filters').innerHTML = '<button type="button" data-f="" aria-pressed="true">All<span>' + tiles + '</span></button>' +
      data.map(function (s) {
        return '<button type="button" data-f="' + esc(s.slug) + '" aria-pressed="false">' + esc(s.title) + '<span>' + s._tiles + '</span></button>';
      }).join('');
    $('#filters').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      filter = b.getAttribute('data-f');
      [].forEach.call(document.querySelectorAll('#filters button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      layout();
    });
  }

  // ---- motion: things rise in as they arrive, and a few layers follow the
  // scroll at their own speed. Transform and opacity only; nothing moves
  // for visitors who ask for reduced motion.
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (entries) {
    var k = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (e.target.classList.contains('tile')) e.target.style.transitionDelay = Math.min(k++ * 70, 420) + 'ms';
      e.target.classList.add('in'); io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function watch(el) { if (el.classList.contains('in')) return; if (io) io.observe(el); else el.classList.add('in'); }
  [].forEach.call(document.querySelectorAll('[data-reveal], .brand'), watch);
  lastN = colCount(); layout();

  // gold ticker: the section names, twice, so the loop has no seam
  var words = data.map(function (s) { return esc(s.title); });
  if (brandSec) words = brandSec.groups.map(function (g) { return '<i>' + esc(g.title) + '</i>'; }).concat(words.slice(1));
  var run = words.map(function (w) { return '<span>' + w + ' <b>✦</b></span>'; }).join('');
  $('#mq').innerHTML = run + run;

  var heroTxt = $('.hero-txt'), orbit = $('#orbit'), worksH = $('#works h2'), mq = $('#mq');
  var brands = [].slice.call(document.querySelectorAll('.brand'));
  var mqX = 0, lastY = scrollY, dir = 1, lastT = 0, speeds = [0, .65, .3, .85, .45];
  function frame(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    var y = scrollY, vy = y - lastY; lastY = y;
    if (vy) dir = vy > 0 ? 1 : -1;
    var vh = innerHeight;

    // ticker: a steady drift, pushed along by the scroll
    var half = mq.scrollWidth / 2;
    mqX -= (0.04 * dt + Math.min(40, Math.abs(vy)) * 0.6) * dir;
    if (half) { mqX %= half; if (mqX > 0) mqX -= half; }
    mq.style.transform = 'translate3d(' + mqX + 'px,0,0)';

    if (!reduce) {
      // hero: the text drifts up and fades, the mark sinks slower
      if (y < vh * 1.3) {
        heroTxt.style.transform = 'translate3d(0,' + (y * -0.12) + 'px,0)';
        heroTxt.style.opacity = Math.max(0, 1 - y / (vh * 0.85));
        orbit.style.transform = 'translate3d(0,' + (y * 0.22) + 'px,0) scale(' + (1 - Math.min(y, vh) * 0.00012) + ')';
      }
      // brands: the picture drifts inside its frame, the ghost number the other way
      brands.forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        b.querySelector('.b-main img').style.transform = 'translate3d(0,' + (p * -46) + 'px,0) scale(1.12)';
        b.querySelector('.b-big').style.transform = 'translate3d(0,' + (p * 90) + 'px,0)';
      });
      // works: columns start staggered and settle into line as you scroll through
      var wr = works.getBoundingClientRect();
      if (wr.bottom > 0 && wr.top < vh) {
        var prog = Math.max(0, Math.min(1, (vh - wr.top) / (wr.height + vh)));
        var lift = (1 - prog) * (innerWidth < 760 ? 90 : 160);
        cols.forEach(function (c, i) { c.style.transform = 'translate3d(0,' + (speeds[i % speeds.length] * lift) + 'px,0)'; });
        worksH.style.transform = 'translate3d(' + ((prog - 0.35) * -90) + 'px,0,0)';
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- nav turns light over the light wall
  var nav = $('.top'), works = $('#works');
  function navTone() {
    var r = works.getBoundingClientRect();
    nav.classList.toggle('light', r.top < nav.offsetHeight && r.bottom > nav.offsetHeight);
  }
  addEventListener('scroll', navTone, { passive: true }); navTone();

  // ---- viewer: walks through the list it was opened from (one brand, or one group)
  var v = $('#viewer'), list = [], cur = 0, opener = null;
  function paint() {
    var p = all[list[cur]];
    $('#vImg').src = p.it.src; $('#vImg').alt = p.it.title; $('#vImg').className = p.it.cut ? 'cut' : '';
    $('#vWhere').textContent = p.where;
    $('#vTitle').textContent = p.it.title;
    $('#vCaption').textContent = p.it.caption || '';
    $('#vNum').textContent = (cur + 1) + ' / ' + list.length;
    var one = list.length < 2; $('#vPrev').hidden = one; $('#vNext').hidden = one;
    [cur + 1, cur - 1].forEach(function (k) { if (list[k] != null) (new Image()).src = all[list[k]].it.src; });
  }
  function open(ids, at) { list = ids; cur = at; opener = document.activeElement; paint(); v.hidden = false; document.body.classList.add('locked'); $('#vClose').focus(); }
  function close() { v.hidden = true; document.body.classList.remove('locked'); if (opener) opener.focus(); }
  function step(d) { if (list.length < 2) return; cur = (cur + d + list.length) % list.length; paint(); }

  $('#main').addEventListener('click', function (e) {
    var b = e.target.closest('[data-list]'); if (!b) return;
    open(b.getAttribute('data-list').split(',').map(Number), +(b.getAttribute('data-at') || 0));
  });
  $('#vClose').addEventListener('click', close);
  $('#vPrev').addEventListener('click', function () { step(-1); });
  $('#vNext').addEventListener('click', function () { step(1); });
  v.addEventListener('click', function (e) { if (e.target === v || e.target.tagName === 'FIGURE') close(); });
  document.addEventListener('keydown', function (e) {
    if (v.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Tab') { // keep focus inside the viewer
      var f = [$('#vClose'), $('#vPrev'), $('#vNext')].filter(function (b) { return !b.hidden; }), i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  var x0 = null;
  v.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  v.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
})();
