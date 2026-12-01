/* home-motion.js — homepage motion, on top of the desk camera in home.js.
   - the hero headline rises in word by word, then its text and numbers
   - a ticker of the tools I use runs between the desk and the projects and
     speeds up with the scroll
   - section headings, project details, skill chips and portfolio previews
     rise in as they arrive; project numbers count up
   - each project's giant name slides sideways as its section passes
   Transform and opacity only; nothing moves for reduced motion.
   Loads after home.js, which builds the sections this animates. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // hero headline, word by word
  var h1 = $('.hero-copy h1');
  if (h1 && !reduce) {
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (w, i) {
      return '<span class="w"><span style="animation-delay:' + (0.15 + i * 0.07).toFixed(2) + 's">' + esc(w) + '</span></span>';
    }).join(' ');
    all('.hero-copy > p, .hero-copy > .row, .hero-copy > .stats').forEach(function (el, i) {
      el.classList.add('hin'); el.style.animationDelay = (0.55 + i * 0.12).toFixed(2) + 's';
    });
  }

  // tools ticker: the skills my projects used most
  var C = window.SiteContent || {}, P = window.SiteProjects || {};
  var used = {};
  (P.PROJECTS || []).forEach(function (p) { (p.tech || []).forEach(function (t) { used[t] = (used[t] || 0) + 1; }); });
  var tools = (C.SKILLS || []).filter(function (s) { return used[s.id]; })
    .sort(function (a, b) { return used[b.id] - used[a.id]; }).slice(0, 14).map(function (s) { return s.name; });
  var dark = $('.dark'), tick = null;
  if (dark && tools.length) {
    var run = tools.map(function (t) { return '<span>' + esc(t) + '<b>✦</b></span>'; }).join('');
    dark.insertAdjacentHTML('afterbegin', '<div class="ticker" aria-hidden="true"><div class="tk-track">' + run + run + '</div></div>');
    tick = $('.tk-track');
  }

  // things that rise in once they arrive
  var rise = all('.intro h2, .intro p, .cvb-head, .design h2, .design > p, .design .row, .contact h2, .contact .two .row, .project .status, .project .facts, .project .tags, .project .proof');
  rise.forEach(function (el) { el.classList.add('rise'); });
  var slots = all('.slots div');
  slots.forEach(function (el, i) { el.classList.add('rise'); el.style.transitionDelay = (i * 0.1) + 's'; });
  all('.t-sk .chip').forEach(function (el, i) { el.style.transitionDelay = Math.min(i * 0.012, 0.6).toFixed(3) + 's'; });

  // count a number up from zero, keeping its commas and decimals
  function countUp(b) {
    var raw = b.textContent, m = raw.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!m) return;
    var digits = m[2], target = parseFloat(digits.replace(/,/g, '')), dec = (digits.split('.')[1] || '').length, comma = digits.indexOf(',') >= 0, t0 = 0;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1100), v = target * (1 - Math.pow(1 - k, 3));
      var s = comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
      b.textContent = m[1] + s + m[3];
      if (k < 1) requestAnimationFrame(step); else b.textContent = raw;
    }
    requestAnimationFrame(step);
  }

  var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      if (e.target.classList.contains('facts')) [].forEach.call(e.target.querySelectorAll('b'), countUp);
    });
  }, { rootMargin: '0px 0px -10% 0px' }) : null;
  rise.concat(slots).forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });

  // scroll-driven layers: the ticker drifts and follows the scroll, the giant
  // project names slide sideways as their sections pass
  var names = all('.project h3, .cvb-head h3');
  var lastY = scrollY, dir = 1, x = 0, lastT = 0;
  function frame(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    var y = scrollY, vy = y - lastY; lastY = y; if (vy) dir = vy > 0 ? 1 : -1;
    if (tick && !reduce) {
      var half = tick.scrollWidth / 2;
      x -= (0.05 * dt + Math.min(40, Math.abs(vy)) * 0.7) * dir;
      if (half) { x %= half; if (x > 0) x -= half; }
      tick.style.transform = 'translate3d(' + x + 'px,0,0)';
    }
    // phones: the names already fill the width, so they stay put
    if (!reduce && innerWidth >= 760) {
      var vh = innerHeight;
      names.forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        // 0 when the name reaches the top third, more the lower it sits; never
        // negative, so the name can't slide past the left edge and get cut off
        var p = Math.max(0, (r.top + r.height / 2) / vh - 0.3);
        n.style.transform = 'translate3d(' + (p * 110) + 'px,0,0)';
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
