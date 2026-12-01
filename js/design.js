/* design.js — builds the Design work page from window.DESIGN, which
   tools/build-design.py writes from the design/ folder. Sections become
   filter buttons and masonry grids; any piece opens in a full-size viewer
   with arrows, keyboard and swipe. */
(function () {
  'use strict';
  var data = (window.DESIGN && window.DESIGN.sections) || [];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var all = [];      // every piece in page order, for the viewer
  var total = 0;
  data.forEach(function (s) { s.groups.forEach(function (g) { total += g.items.length; }); });

  if (!total) { $('#empty').hidden = false; return; }
  $('#count').innerHTML = '<b>' + total + '</b> pieces in <b>' + data.length + '</b> section' + (data.length > 1 ? 's' : '');

  // sections
  var html = '';
  data.forEach(function (s) {
    var n = 0; s.groups.forEach(function (g) { n += g.items.length; });
    html += '<section class="sec" id="' + esc(s.slug) + '" data-sec="' + esc(s.slug) + '" aria-labelledby="h-' + esc(s.slug) + '">' +
      '<div class="sec-head"><h2 id="h-' + esc(s.slug) + '">' + esc(s.title) + '</h2><small>' + n + (n > 1 ? ' pieces' : ' piece') + '</small></div>' +
      (s.about ? '<p class="about">' + esc(s.about) + '</p>' : '');
    s.groups.forEach(function (g) {
      html += '<div class="group">' + (g.title ? '<h3>' + esc(g.title) + '</h3>' : '') + (g.about ? '<p class="about">' + esc(g.about) + '</p>' : '') + '<div class="grid">';
      g.items.forEach(function (it) {
        var i = all.length;
        all.push({ it: it, where: s.title + (g.title ? ' · ' + g.title : '') });
        html += '<button class="piece" type="button" data-i="' + i + '" aria-label="Open ' + esc(it.title) + ' full size">' +
          '<img class="loading" src="' + esc(it.thumb) + '" alt="' + esc(it.title) + '" width="' + it.w + '" height="' + it.h + '" loading="lazy" decoding="async">' +
          '<span class="tag">' + esc(it.title) + '</span></button>';
      });
      html += '</div></div>';
    });
    html += '</section>';
  });
  $('#sections').innerHTML = html;
  [].forEach.call(document.querySelectorAll('.piece img'), function (img) {
    if (img.complete) img.classList.remove('loading');
    else img.addEventListener('load', function () { img.classList.remove('loading'); });
  });

  // hero preview: the first piece of up to three different groups, fanned out
  var picks = [];
  data.forEach(function (s) { s.groups.forEach(function (g) { if (picks.length < 3) picks.push(g.items[0]); }); });
  $('#stack').innerHTML = picks.map(function (it) { return '<img src="' + esc(it.thumb) + '" alt="" width="' + it.w + '" height="' + it.h + '">'; }).join('');

  // the picker sticks right under the nav, whatever height the nav wraps to
  function navH() { document.documentElement.style.setProperty('--nav', $('.top').offsetHeight + 'px'); }
  navH(); addEventListener('resize', navH);

  // section filter (only worth showing when there is more than one section)
  if (data.length > 1) {
    var f = $('#filters');
    f.innerHTML = '<button type="button" data-f="" aria-pressed="true">All<span>' + total + '</span></button>' +
      data.map(function (s) {
        var n = 0; s.groups.forEach(function (g) { n += g.items.length; });
        return '<button type="button" data-f="' + esc(s.slug) + '" aria-pressed="false">' + esc(s.title) + '<span>' + n + '</span></button>';
      }).join('');
    f.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      show(b.getAttribute('data-f'), true);
    });
  }
  function show(slug, scroll) {
    [].forEach.call(document.querySelectorAll('#filters button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === slug)); });
    [].forEach.call(document.querySelectorAll('.sec'), function (s) { s.hidden = !!slug && s.getAttribute('data-sec') !== slug; });
    if (history.replaceState) history.replaceState(null, '', slug ? '#' + slug : location.pathname);
    if (scroll) {
      // land just above the sections, below the nav and the stuck picker
      var top = $('#sections').getBoundingClientRect().top + scrollY - $('.top').offsetHeight - $('#filters').offsetHeight + 20;
      if (scrollY > top) scrollTo({ top: top });
    }
  }
  var start = location.hash.slice(1);
  if (start && document.querySelector('[data-sec="' + start.replace(/"/g, '') + '"]')) show(start, false);

  // viewer
  var v = $('#viewer'), cur = 0, opener = null;
  function paint() {
    var p = all[cur];
    $('#vImg').src = p.it.src; $('#vImg').alt = p.it.title;
    $('#vWhere').textContent = p.where;
    $('#vTitle').textContent = p.it.title;
    $('#vCaption').textContent = p.it.caption || '';
    $('#vNum').textContent = (cur + 1) + ' / ' + all.length;
    // warm the neighbours so arrows feel instant
    [cur + 1, cur - 1].forEach(function (k) { if (all[k]) (new Image()).src = all[k].it.src; });
  }
  function open(i) { cur = i; opener = document.activeElement; paint(); v.hidden = false; document.body.classList.add('locked'); $('#vClose').focus(); }
  function close() { v.hidden = true; document.body.classList.remove('locked'); if (opener) opener.focus(); }
  function step(d) { cur = (cur + d + all.length) % all.length; paint(); }

  $('#sections').addEventListener('click', function (e) {
    var b = e.target.closest('.piece'); if (b) open(+b.getAttribute('data-i'));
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
      var f = [$('#vClose'), $('#vPrev'), $('#vNext')], i = f.indexOf(document.activeElement);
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
