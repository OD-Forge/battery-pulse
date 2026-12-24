/* Battery Pulse site. Plain JS, no dependencies. Lenis (optional) is loaded from a CDN; the site works without it. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var PAGE = root.getAttribute('data-page') || 'home';
  var STORE_URL = 'https://apps.microsoft.com/search/publisher?name=OD%20Forge'; /* studio's Store page for now; put the app's own product URL here */
  var RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lenis = null;

  /* ---------- i18n ---------- */
  var KEY = 'batterypulse-lang';
  var LANGS = window.DilSecici.diller; /* shared list: dil-secici.js */
  var CODES = LANGS.map(function (l) { return l[0]; }), RTL = { ar: 1, fa: 1 };
  var OG = { en: 'en_US', tr: 'tr_TR', zh: 'zh_CN', ja: 'ja_JP', ko: 'ko_KR', ar: 'ar_AR', th: 'th_TH', hi: 'hi_IN', vi: 'vi_VN', id: 'id_ID', ru: 'ru_RU', uk: 'uk_UA', pl: 'pl_PL', cs: 'cs_CZ', ro: 'ro_RO', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', it: 'it_IT', pt: 'pt_BR', nl: 'nl_NL', sr: 'sr_RS', fa: 'fa_IR' };
  var lang = 'en', wanted = 'en';
  function known(c) { return CODES.indexOf(c) >= 0; }
  function detect() {
    var q = /[?&]lang=([a-z]{2})\b/.exec(location.search);
    if (q && known(q[1])) return q[1];
    try { var s = localStorage.getItem(KEY); if (known(s)) return s; } catch (e) {}
    var list = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) { var c = String(list[i]).slice(0, 2).toLowerCase(); if (known(c)) return c; }
    return 'en';
  }
  /* strings for languages other than EN/TR live in assets/lang/xx.js and are fetched on first use */
  function loadLang(l, done) {
    var D = window.I18N || (window.I18N = {});
    if (D[l]) return done(l);
    var s = d.createElement('script'); s.src = 'assets/lang/' + l + '.js';
    s.onload = function () { done(D[l] ? l : 'en'); };
    s.onerror = function () { s.remove(); done('en'); };
    d.head.appendChild(s);
  }
  function t(k) { var D = window.I18N || {}; return (D[lang] && D[lang][k] != null) ? D[lang][k] : ((D.en && D.en[k]) || ''); }
  function splitWords(el, text) {
    el.textContent = '';
    var parts;
    if ((lang === 'zh' || lang === 'ja' || lang === 'th') && window.Intl && Intl.Segmenter) {
      parts = []; Array.from(new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)).forEach(function (s) {
        if (s.isWordLike || !parts.length) parts.push(s.segment); else parts[parts.length - 1] += s.segment;
      });
    } else parts = text.split(' ').map(function (w, i, a) { return i < a.length - 1 ? w + ' ' : w; });
    parts.forEach(function (w) {
      var s = d.createElement('span'); s.className = 'w'; s.textContent = w.replace(/ $/, ''); el.appendChild(s);
      if (/ $/.test(w)) el.appendChild(d.createTextNode(' '));
    });
    el._words = $$('.w', el);
  }
  function setMeta(sel, attr, val) { var m = $(sel); if (m) m.setAttribute(attr, val); }
  function apply(l) {
    lang = l;
    root.lang = l;
    root.dir = RTL[l] ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(function (e) { e.textContent = t(e.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (e) { e.innerHTML = t(e.getAttribute('data-i18n-html')); });
    $$('[data-i18n-attr]').forEach(function (e) {
      e.getAttribute('data-i18n-attr').split(';').forEach(function (p) {
        var kv = p.split(':'); if (kv[1]) e.setAttribute(kv[0].trim(), t(kv[1].trim()));
      });
    });
    $$('[data-i18n-words]').forEach(function (e) { splitWords(e, t(e.getAttribute('data-i18n-words'))); });
    $$('img[data-shot]').forEach(function (i) { i.src = 'assets/shots/' + (l === 'tr' ? 'tr' : 'en') + '-' + i.getAttribute('data-shot') + '.webp'; });
    var pg = PAGE === 'privacy';
    d.title = t(pg ? 'ptitle' : 'title');
    setMeta('meta[name=description]', 'content', t(pg ? 'pdesc' : 'desc'));
    setMeta('meta[property="og:title"]', 'content', t(pg ? 'ptitle' : 'title'));
    setMeta('meta[property="og:description"]', 'content', t(pg ? 'pdesc' : 'desc'));
    setMeta('meta[property="og:locale"]', 'content', OG[l] || 'en_US');
    pickerSync();
    $$('[data-count]').forEach(function (e) { if (!e._counting) e.textContent = Number(e.getAttribute('data-count')).toLocaleString(l); });
    mockRender(true);
    if (howEl && howEl._fit) setTimeout(howEl._fit, 0);
    if (typeof tocLabel === 'function') tocLabel();
    scrollTick();
  }

  /* ---------- language picker: shared component (dil-secici.js) does the panel, light sweep and blur-in ---------- */
  var picker = null;
  function pickerSync() { if (picker) picker.guncelle(lang); }
  function initPicker() {
    picker = window.DilSecici.kur({
      yer: $('.ls'),
      yukle: function (l, ok, fail) { loadLang(l, function (got) { got === l ? ok() : fail(); }); },
      uygula: function (l) { try { localStorage.setItem(KEY, l); } catch (e) {} apply(l); },
      acilinca: function () { if (root.classList.contains('menu-open')) { var b = $('.burger'); if (b) b.click(); } if (lenis) lenis.stop(); },
      kapaninca: function () { if (lenis) lenis.start(); }
    });
    pickerSync();
  }

  /* ---------- hero preview mock ---------- */
  var scen = [
    [78, 42, 18, 64],
    [76, 40, 100, 63],
    [55, 61, 84, 22],
    [54, 58, 80, 100]
  ];
  var si = 0, mockEls = [];
  function colorFor(p) { return p >= 50 ? 'var(--success)' : (p > 20 ? 'var(--warning)' : 'var(--danger)'); }
  function fmtTime(p) {
    var mins = Math.round(p * 5.2), h = Math.floor(mins / 60), m = mins % 60;
    return t('tHM').replace('{h}', h).replace('{m}', (m < 10 ? '0' : '') + m);
  }
  function mockRender(instant) {
    mockEls.forEach(function (el, i) {
      var p = scen[si][i], pct = $('.pct', el), meta = $('.meta', el);
      el.style.setProperty('--c', colorFor(p)); el.style.setProperty('--p', p + '%');
      pct.textContent = p + '%';
      if (p >= 100) { meta.textContent = ''; meta.classList.remove('w'); }
      else if (p <= 20) { meta.textContent = t('pvLow'); meta.classList.add('w'); }
      else { meta.textContent = t('pvEst').replace('{0}', fmtTime(p)); meta.classList.remove('w'); }
    });
  }
  function mockInit() {
    mockEls = $$('.hero-card .dev');
    if (!mockEls.length) return;
    mockRender(true);
    var wrap = $('.hero-card-wrap'), hover = false, vis = true;
    wrap.addEventListener('mouseenter', function () { hover = true; });
    wrap.addEventListener('mouseleave', function () { hover = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(wrap);
    if (!RM) setInterval(function () {
      if (d.hidden || hover || !vis) return;
      si = (si + 1) % scen.length; mockRender();
    }, 3600);
  }

  /* ---------- scroll driven state ---------- */
  var navEl, progEl, stmtEl, howEl, tlEl, linkEls = [], secIds = [], indEl, tocEls = [], docSecs = [], mNm, mRing, tocLabel;
  var ticking = false;
  function scrollTick() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false;
    var vh = innerHeight, y = scrollY, H = root.scrollHeight - vh;
    if (progEl) progEl.style.transform = 'scaleX(' + (H > 0 ? clamp(y / H, 0, 1) : 0) + ')';
    if (navEl) navEl.classList.toggle('scrolled', y > 40);
    if (stmtEl && stmtEl._words) {
      var r = stmtEl.getBoundingClientRect();
      var p = clamp((vh * 0.85 - r.top) / (vh * 0.4 + r.height), 0, 1), n = stmtEl._words.length;
      stmtEl._words.forEach(function (w, i) { w.classList.toggle('on', i < Math.round(p * n)); });
    }
    if (howEl) {
      var hr = howEl.getBoundingClientRect(), travel = hr.height - vh;
      var hp = travel > 0 ? clamp(-hr.top / travel, 0, 0.9999) : 0, idx = Math.floor(hp * 3), inner = hp * 3 - idx;
      $$('.step', howEl).forEach(function (s, i) {
        s.classList.toggle('on', i === idx); s.classList.toggle('done', i < idx);
        s.style.setProperty('--pr', i < idx ? 1 : (i === idx ? inner.toFixed(3) : 0));
        s.setAttribute('aria-current', i === idx ? 'step' : 'false');
      });
      $$('.stage .sc', howEl).forEach(function (s, i) { s.classList.toggle('on', i === idx); });
      if (howEl._idx !== idx) { howEl._idx = idx; if (howEl._fit) setTimeout(howEl._fit, 520); }
    }
    if (tlEl) {
      var tr = tlEl.getBoundingClientRect();
      tlEl.style.setProperty('--fp', clamp((vh * 0.65 - tr.top) / tr.height, 0, 1).toFixed(3));
      $$('.tli', tlEl).forEach(function (e) { e.classList.toggle('on', e.getBoundingClientRect().top < vh * 0.65); });
    }
    if (linkEls.length) {
      var cur = null;
      secIds.forEach(function (id, i) { var s = d.getElementById(id); if (s && s.getBoundingClientRect().top <= vh * 0.4) cur = i; });
      linkEls.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
      moveInd(cur != null ? linkEls[cur] : null);
    }
    if (docSecs.length) {
      var c = 0;
      docSecs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= vh * 0.3) c = i; });
      tocEls.forEach(function (a, i) { a.classList.toggle('on', i === c); });
      if (mNm) { mNm.textContent = tocEls[c] ? tocEls[c].textContent : ''; mNm._i = c; }
      if (mRing) {
        var dr = $('.doc').getBoundingClientRect(), pp = clamp(-dr.top / Math.max(1, dr.height - vh), 0, 1);
        mRing.setAttribute('stroke-dashoffset', (75.4 * (1 - pp)).toFixed(1));
      }
    }
  }
  function moveInd(a) {
    if (!indEl) return;
    if (!a) { indEl.style.opacity = 0; return; }
    var pr = a.parentNode.getBoundingClientRect(), ar = a.getBoundingClientRect();
    indEl.style.opacity = 1; indEl.style.width = (ar.width - 28) + 'px';
    indEl.style.transform = 'translateX(' + (ar.left - pr.left + 14) + 'px)';
  }
  function goTo(el, off) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: off || -80 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + (off || -80), behavior: RM ? 'auto' : 'smooth' });
  }

  /* ---------- reveal / counters / shield ---------- */
  function initObservers() {
    $$('[data-stagger]').forEach(function (p) { $$('.rv', p).forEach(function (c, i) { c.style.setProperty('--d', (i * 70) + 'ms'); }); });
    var all = $$('.rv,.img-rv,[data-count]');
    if (!('IntersectionObserver' in window)) { all.concat($$('.shield')).forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var e = en.target; io.unobserve(e);
        if (e.hasAttribute('data-count')) countUp(e); else e.classList.add('in');
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    all.forEach(function (e) { io.observe(e); });
    var sio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); sio.unobserve(en.target); } }); }, { threshold: 0.35 });
    $$('.shield').forEach(function (e) { sio.observe(e); });
    $$('.draw').forEach(function (e) { if (e.style.getPropertyValue('--l')) return; try { e.style.setProperty('--l', Math.ceil(e.getTotalLength()) + 2); } catch (x) { e.style.setProperty('--l', 800); } });
  }
  function countUp(e) {
    var to = Number(e.getAttribute('data-count'));
    if (RM || to === 0) { e.textContent = to.toLocaleString(lang); return; }
    var t0 = performance.now(), dur = 1300; e._counting = true;
    (function step(now) {
      var p = clamp((now - t0) / dur, 0, 1), v = 1 - Math.pow(1 - p, 4);
      e.textContent = Math.round(to * v).toLocaleString(lang);
      if (p < 1) requestAnimationFrame(step); else e._counting = false;
    })(t0);
  }

  /* ---------- cards ---------- */
  function initCards() {
    if (RM || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    $$('.card').forEach(function (c) {
      c.addEventListener('pointerenter', function () { c.classList.add('tilt'); });
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
        c.style.transform = 'perspective(900px) translateY(-4px) rotateX(' + ((0.5 - y) * 8).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 8).toFixed(2) + 'deg)';
      });
      c.addEventListener('pointerleave', function () { c.classList.remove('tilt'); c.style.transform = ''; });
    });
  }

  /* ---------- nav / menu ---------- */
  function initNav() {
    navEl = $('.nav'); progEl = $('.progress'); indEl = $('.links .ind');
    linkEls = $$('.links a[href^="#"]'); secIds = linkEls.map(function (a) { return a.getAttribute('href').slice(1); });
    linkEls.forEach(function (a) {
      a.addEventListener('mouseenter', function () { moveInd(a); });
      a.addEventListener('mouseleave', scrollTick);
    });
    var burger = $('.burger'), mm = $('.mmenu');
    function menu(open) {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', t(open ? 'navClose' : 'navMenu'));
      d.body.style.overflow = open ? 'hidden' : '';
      if (lenis) open ? lenis.stop() : lenis.start();
      if (open) { var f = $('a', mm); if (f) setTimeout(function () { f.focus(); }, 60); } else burger.focus({ preventScroll: true });
    }
    if (burger) {
      burger.addEventListener('click', function () { menu(!root.classList.contains('menu-open')); });
      d.addEventListener('keydown', function (e) {
        if (!root.classList.contains('menu-open')) return;
        if (e.key === 'Escape') { menu(false); return; }
        if (e.key === 'Tab') {
          var f = [burger].concat($$('a', mm)), i = f.indexOf(d.activeElement);
          e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
      });
      mm.addEventListener('click', function (e) { if (e.target === mm) menu(false); });
      $$('a', mm).forEach(function (a) { a.addEventListener('click', function () { if (root.classList.contains('menu-open')) { root.classList.remove('menu-open'); d.body.style.overflow = ''; if (lenis) lenis.start(); } }); });
      matchMedia('(min-width:1241px)').addEventListener('change', function (m) { if (m.matches && root.classList.contains('menu-open')) menu(false); });
    }
    $$('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      a.addEventListener('click', function (e) {
        var el = $(id); if (!el) return; e.preventDefault();
        history.replaceState(null, '', id); goTo(el, id === '#top' ? 0 : -70);
      });
    });
    window.addEventListener('resize', scrollTick);
  }

  /* ---------- how it works ---------- */
  function initHow() {
    howEl = $('.how'); if (!howEl) return;
    var stage = $('.stage', howEl);
    function fit() {
      if (!stage) return;
      var sw = stage.clientWidth, sh = stage.clientHeight;
      $$('.sc', howEl).forEach(function (sc) {
        var c = sc.firstElementChild; if (!c) return;
        c.style.transform = 'none';
        var k = Math.min(1, sw / c.offsetWidth, (sh - 8) / c.offsetHeight);
        c.style.transform = 'translateY(' + Math.max(0, (sh - c.offsetHeight * k) / 2).toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
      });
    }
    fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
    howEl._fit = fit;
    $$('.step', howEl).forEach(function (s, i) {
      s.addEventListener('click', function () {
        var travel = howEl.offsetHeight - innerHeight;
        var top = howEl.getBoundingClientRect().top + scrollY + travel * ((i + 0.5) / 3);
        if (lenis) lenis.scrollTo(top, { immediate: false }); else window.scrollTo({ top: top, behavior: RM ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- privacy toc ---------- */
  function initToc() {
    docSecs = $$('.doc section'); if (!docSecs.length) return;
    tocEls = $$('.toc a'); mNm = $('.ptoc-m .nm'); mRing = $('.ptoc-m .rg .v');
    tocLabel = function () { if (mNm) { mNm.textContent = tocEls[mNm._i || 0] ? tocEls[mNm._i || 0].textContent : ''; } };
    var pv = $('.ptoc-m [data-dir="-1"]'), nx = $('.ptoc-m [data-dir="1"]');
    function step(dir) { var i = clamp((mNm._i || 0) + dir, 0, docSecs.length - 1); goTo(docSecs[i], -90); }
    if (pv) pv.addEventListener('click', function () { step(-1); });
    if (nx) nx.addEventListener('click', function () { step(1); });
  }

  /* ---------- splash + transitions ---------- */
  function reveal() {
    root.classList.add('ready'); if (lenis) lenis.start();
    if (!root.classList.contains('pt-in')) return;
    var img = $('.pt img'), fired = false;
    var out = function () {
      if (fired) return; fired = true;
      setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(function () {
        root.classList.add('pt-out'); root.classList.remove('pt-in');
        setTimeout(function () { root.classList.remove('pt-out'); }, 650);
      }); }); }, Math.max(0, 550 - performance.now()));
    };
    if (!img || img.complete) out(); else { img.addEventListener('load', out); img.addEventListener('error', out); setTimeout(out, 1500); }
  }
  /* the opening screen itself is acilis.js; the page intro waits for it */
  function initSplash() {
    window.__splashDone.then(function () { root.classList.remove('sp-lock'); reveal(); });
  }
  function initTransitions() {
    var pt = $('.pt');
    try { sessionStorage.removeItem('bp-pt'); } catch (e) {}
    $$('a[data-pt]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        try { sessionStorage.setItem('bp-pt', '1'); } catch (x) {}
        if (RM || !pt) { location.href = a.href; return; }
        pt.classList.add('on'); setTimeout(function () { location.href = a.href; }, 480);
      });
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted && pt) { pt.classList.remove('on'); root.classList.remove('pt-in'); } });
  }

  /* ---------- store links ---------- */
  function initStore() {
    $$('[data-store]').forEach(function (a) {
      if (STORE_URL) { a.href = STORE_URL; a.target = '_blank'; a.rel = 'noopener'; }
      else a.addEventListener('click', function (e) { e.preventDefault(); });
    });
  }

  /* ---------- lenis ---------- */
  function initLenis() {
    if (RM || !window.Lenis || matchMedia('(pointer:coarse)').matches) return;
    try {
      lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
      if (root.classList.contains('sp-lock')) lenis.stop();
      lenis.on('scroll', scrollTick);
      (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
    } catch (e) { lenis = null; }
  }

  /* ---------- boot ---------- */
  function boot() {
    root.classList.remove('no-js');
    stmtEl = $('[data-i18n-words]'); tlEl = $('.tl');
    wanted = detect();
    loadLang(wanted, function (l) {
      apply(l);
      initNav(); initPicker(); initHow(); initToc(); initCards(); initObservers(); initStore(); initTransitions(); mockInit(); initLenis();
      window.addEventListener('scroll', scrollTick, { passive: true });
      scrollTick();
      initSplash();
    });
    var hd = $('.skip'); if (hd) hd.addEventListener('click', function () { var m = $('main'); if (m) m.focus && m.focus(); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
