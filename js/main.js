/* ClearView Glass · main.js */
(function () {
  'use strict';

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Glass cards: tap to open on touch screens ---------- */
  var cards = document.querySelectorAll('.glass-card');
  function closeAll() { cards.forEach(function (c) { c.classList.remove('is-open'); }); }
  cards.forEach(function (card) {
    var photo = card.querySelector('.card-photo');
    var close = card.querySelector('.card-close');
    photo.addEventListener('click', function () {
      var wasOpen = card.classList.contains('is-open');
      closeAll();
      if (!wasOpen) card.classList.add('is-open');
    });
    close.addEventListener('click', function (e) {
      e.stopPropagation();
      card.classList.remove('is-open');
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.glass-card')) closeAll();
  });


  /* ---------- Service filter tabs (with material dropdowns) ---------- */
  var tabsWrap = document.querySelector('.tabs');
  var plainTabs = document.querySelectorAll('.tab:not(.tab-dd-btn)');
  var ddWraps = document.querySelectorAll('.tab-dd');
  var gridEmpty = document.querySelector('.grid-empty');

  function closeMenus() {
    ddWraps.forEach(function (w) {
      w.classList.remove('is-open');
      w.querySelector('.tab-dd-btn').setAttribute('aria-expanded', 'false');
    });
  }
  function applyFilter(cat, mat, activeBtn) {
    closeAll();
    var shown = 0;
    cards.forEach(function (c) {
      var ok = cat === 'all' || (c.getAttribute('data-cat') === cat &&
        (!mat || (' ' + c.getAttribute('data-mat') + ' ').indexOf(' ' + mat + ' ') !== -1));
      c.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });
    if (gridEmpty) gridEmpty.hidden = shown > 0;
    document.querySelectorAll('.tab').forEach(function (t) {
      var on = t === activeBtn;
      t.classList.toggle('is-active', on);
      if (!t.classList.contains('tab-dd-btn')) t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-opt').forEach(function (o) {
      o.classList.toggle('is-active', o.getAttribute('data-filter') === cat && (o.getAttribute('data-mat') || '') === (mat || '') && cat !== 'all');
    });
  }
  plainTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      closeMenus();
      ddWraps.forEach(function (w) { w.querySelector('.tab-label').textContent = w.getAttribute('data-base'); });
      applyFilter(tab.getAttribute('data-filter'), '', tab);
    });
  });
  ddWraps.forEach(function (w) {
    var btn = w.querySelector('.tab-dd-btn');
    var label = w.querySelector('.tab-label');
    w.setAttribute('data-base', label.textContent);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = w.classList.contains('is-open');
      closeMenus();
      if (!open) { w.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
    w.querySelectorAll('.tab-opt').forEach(function (opt) {
      opt.addEventListener('click', function (e) {
        e.stopPropagation();
        ddWraps.forEach(function (o) { if (o !== w) o.querySelector('.tab-label').textContent = o.getAttribute('data-base'); });
        label.textContent = opt.getAttribute('data-label').replace('&amp;', '&');
        applyFilter(opt.getAttribute('data-filter'), opt.getAttribute('data-mat'), btn);
        closeMenus();
      });
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.tab-dd')) closeMenus();
  });

  /* ---------- Before & after sliders ---------- */
  document.querySelectorAll('.ba').forEach(function (fig) {
    var range = fig.querySelector('.ba-range');
    var frame = fig.querySelector('.ba-frame');
    function set(v) {
      v = Math.max(0, Math.min(100, Number(v) || 0));
      fig.style.setProperty('--pos', v + '%');
      range.value = v;
    }
    // Keyboard users still move the slider with the arrow keys
    range.addEventListener('input', function () { set(range.value); });
    set(range.value);

    // Drag anywhere on the photo, with a finger or the mouse
    var active = false, moving = false, startX = 0, startY = 0;
    function at(e) {
      var r = frame.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * 100;
    }
    frame.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true; startX = e.clientX; startY = e.clientY;
      if (frame.setPointerCapture) { try { frame.setPointerCapture(e.pointerId); } catch (err) {} }
      // A mouse click moves the handle straight away. A finger waits until it
      // slides sideways, so scrolling the page over a photo leaves the handle alone.
      moving = e.pointerType === 'mouse';
      if (moving) { set(at(e)); e.preventDefault(); }
    });
    frame.addEventListener('pointermove', function (e) {
      if (!active) return;
      if (!moving) {
        var dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dy > 8 && dy > dx) { active = false; return; }   // this is a page scroll
        if (dx < 4) return;
        moving = true;
      }
      set(at(e));
    });
    frame.addEventListener('pointerup', function (e) {
      // a plain tap jumps the handle to the tapped point
      if (active) set(at(e));
      active = false; moving = false;
    });
    frame.addEventListener('pointercancel', function () { active = false; moving = false; });
  });

  /* ---------- Reviews: load approved reviews from data/reviews.json ---------- */
  var grid = document.getElementById('review-grid');
  if (grid) {
    fetch('data/reviews.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (list) {
        if (!Array.isArray(list) || !list.length) {
          grid.innerHTML = '<p class="review-empty">Our first customer reviews will appear here soon. Had work done by us? Use the form below.</p>';
          return;
        }
        grid.innerHTML = list.map(function (r) {
          var n = Math.max(1, Math.min(5, Number(r.rating) || 5));
          var stars = '\u2605'.repeat(n) + '<span class="stars-off">' + '\u2605'.repeat(5 - n) + '</span>';
          var meta = [r.area, r.glass].filter(Boolean).join(' \u00b7 ');
          return '<blockquote class="review">' +
            '<span class="stars" aria-label="' + n + ' out of 5 stars">' + stars + '</span>' +
            '<p>' + esc(r.text) + '</p>' +
            '<footer><strong>' + esc(r.name) + '</strong><span>' + esc(meta) + '</span></footer>' +
            '</blockquote>';
        }).join('');
      })
      .catch(function () {
        grid.innerHTML = '<p class="review-empty">Our first customer reviews will appear here soon. Had work done by us? Use the form below.</p>';
      });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();
