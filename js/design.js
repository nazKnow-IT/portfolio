/* design.js — builds the Design work page from window.DESIGN, which
   tools/build-design.py writes from the design/ folder. Sections become
   filter buttons; a section made of named sub-folders (one per brand, say)
   shows one card per sub-folder, the rest are masonry grids. Any piece opens
   in a full-size viewer with arrows, keyboard and swipe. */
(function () {
  'use strict';
  var data = (window.DESIGN && window.DESIGN.sections) || [];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var all = [];      // every piece in page order; the viewer walks a list of indexes into it
  var total = 0;
  data.forEach(function (s) { s.groups.forEach(function (g) { total += g.items.length; }); });

  if (!total) { $('#empty').hidden = false; return; }
  var projects = 0;
  data.forEach(function (s) { if (isCards(s)) projects += s.groups.length; });
  $('#count').innerHTML = '<b>' + total + '</b> pieces' + (projects ? ' · <b>' + projects + '</b> brands' : '') +
    ' in <b>' + data.length + '</b> section' + (data.length > 1 ? 's' : '');

  function isCards(s) { return s.groups.length > 1 && s.groups.every(function (g) { return g.title; }); }
  function seq(items, where) { return items.map(function (it) { all.push({ it: it, where: where }); return all.length - 1; }); }
  function pic(it, cls) {
    return '<img class="loading' + (cls ? ' ' + cls : '') + '" src="' + esc(it.thumb) + '" alt="' + esc(it.title) + '" width="' + it.w + '" height="' + it.h + '" loading="lazy" decoding="async">';
  }

  // sections
  var html = '';
  data.forEach(function (s) {
    var n = 0; s.groups.forEach(function (g) { n += g.items.length; });
    var cards = isCards(s);
    html += '<section class="sec" id="' + esc(s.slug) + '" data-sec="' + esc(s.slug) + '" aria-labelledby="h-' + esc(s.slug) + '">' +
      '<div class="sec-head"><h2 id="h-' + esc(s.slug) + '">' + esc(s.title) + '</h2><small>' +
      (cards ? s.groups.length + ' brands · ' : '') + n + (n > 1 ? ' pieces' : ' piece') + '</small></div>' +
      (s.about ? '<p class="about">' + esc(s.about) + '</p>' : '');
    if (cards) {
      html += '<div class="cards">';
      s.groups.forEach(function (g) {
        var ids = seq(g.items, s.title + ' · ' + g.title);
        html += '<button class="card" type="button" data-list="' + ids.join(',') + '" aria-label="Open ' + esc(g.title) + ', ' + g.items.length + ' pieces">' +
          '<span class="card-pics">' + g.items.map(function (it, k) { return pic(it, k ? '' : 'on'); }).join('') + '</span>' +
          '<span class="card-txt"><b>' + esc(g.title) + '</b><small>' + (g.about ? esc(g.about) + ' · ' : '') + g.items.length + (g.items.length > 1 ? ' views' : ' view') + '</small></span>' +
          (g.items.length > 1 ? '<span class="dots">' + g.items.map(function (_, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join('') + '</span>' : '') +
          '</button>';
      });
      html += '</div>';
    } else {
      // column width follows the shape of the pieces: wide spreads get wide columns
      var ar = 0, c = 0;
      s.groups.forEach(function (g) { g.items.forEach(function (it) { ar += it.w / it.h; c++; }); });
      var colw = Math.round(Math.max(230, Math.min(520, 260 * ar / c)));
      s.groups.forEach(function (g) {
        var ids = seq(g.items, s.title + (g.title ? ' · ' + g.title : ''));
        html += '<div class="group">' + (g.title ? '<h3>' + esc(g.title) + '</h3>' : '') + (g.about ? '<p class="about">' + esc(g.about) + '</p>' : '') +
          '<div class="grid" style="--colw:' + colw + 'px' +
          // a short row stays a sensible size instead of tiny pieces in a wide page
          (g.items.length < 4 ? ';max-width:' + Math.round(g.items.length * colw * 1.5 + (g.items.length - 1) * 16) + 'px' : '') + '">';
        g.items.forEach(function (it, k) {
          html += '<button class="piece" type="button" data-list="' + ids.join(',') + '" data-at="' + k + '" aria-label="Open ' + esc(it.title) + ' full size">' +
            pic(it) + '<span class="tag">' + esc(it.title) + '</span></button>';
        });
        html += '</div></div>';
      });
    }
    html += '</section>';
  });
  $('#sections').innerHTML = html;
  [].forEach.call(document.querySelectorAll('#sections img'), function (img) {
    if (img.complete) img.classList.remove('loading');
    else img.addEventListener('load', function () { img.classList.remove('loading'); });
  });

  // brand cards: hovering steps through the brand's other views
  [].forEach.call(document.querySelectorAll('.card'), function (card) {
    var imgs = card.querySelectorAll('.card-pics img'), dots = card.querySelectorAll('.dots i'), k = 0, t = null;
    if (imgs.length < 2) return;
    function go(n) {
      imgs[k].classList.remove('on'); if (dots[k]) dots[k].classList.remove('on');
      k = n % imgs.length;
      imgs[k].classList.add('on'); if (dots[k]) dots[k].classList.add('on');
    }
    card.addEventListener('mouseenter', function () { go(k + 1); t = setInterval(function () { go(k + 1); }, 1300); });
    card.addEventListener('mouseleave', function () { clearInterval(t); go(0); });
  });

  // hero preview: the first piece of up to three different groups, fanned out
  var picks = [];
  data.forEach(function (s) { s.groups.forEach(function (g) { if (picks.length < 3) picks.push(g.items[0]); }); });
  // the last one sits on top, so the first section leads
  if (data.length > 2) picks = [data[1].groups[0].items[0], data[2].groups[0].items[0], data[0].groups[0].items[0]];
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

  // viewer: walks through the list it was opened from (one brand, or one grid)
  var v = $('#viewer'), list = [], cur = 0, opener = null;
  function paint() {
    var p = all[list[cur]];
    $('#vImg').src = p.it.src; $('#vImg').alt = p.it.title;
    $('#vWhere').textContent = p.where;
    $('#vTitle').textContent = p.it.title;
    $('#vCaption').textContent = p.it.caption || '';
    $('#vNum').textContent = (cur + 1) + ' / ' + list.length;
    var one = list.length < 2; $('#vPrev').hidden = one; $('#vNext').hidden = one;
    // warm the neighbours so arrows feel instant
    [cur + 1, cur - 1].forEach(function (k) { if (list[k] != null) (new Image()).src = all[list[k]].it.src; });
  }
  function open(ids, at) { list = ids; cur = at; opener = document.activeElement; paint(); v.hidden = false; document.body.classList.add('locked'); $('#vClose').focus(); }
  function close() { v.hidden = true; document.body.classList.remove('locked'); if (opener) opener.focus(); }
  function step(d) { if (list.length < 2) return; cur = (cur + d + list.length) % list.length; paint(); }

  $('#sections').addEventListener('click', function (e) {
    var b = e.target.closest('[data-list]'); if (!b) return;
    var ids = b.getAttribute('data-list').split(',').map(Number);
    var at = +(b.getAttribute('data-at') || 0);
    if (b.classList.contains('card')) at = [].indexOf.call(b.querySelectorAll('.card-pics img'), b.querySelector('.card-pics img.on'));
    open(ids, Math.max(0, at));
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
