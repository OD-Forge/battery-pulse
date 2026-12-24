/* Açılış ekranı. Her sitede aynı dosya kullanılır, renkler --sp-* değişkenlerinden gelir.
   <body>'nin hemen başında, defer OLMADAN çalışır ki sayfa bir an bile görünmesin:

   <div id="splash" lang="en" aria-hidden="true"></div>
   <script src="assets/acilis.js"></script>
   <script>Acilis.oynat({ oyna: true, studyo: 'OD FORGE', studyoLogo: 'assets/od-forge.webp', urun: 'Uygulama Adı', ikon: 'assets/ikon.webp' });</script>

   window.__splashDone bir Promise'dir; ana sayfanın giriş animasyonu onu bekler. */
(function () {
  'use strict';
  function kac(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function harfler(yazi, bas) {
    return Array.from(yazi).map(function (h, i) { return h === ' ' ? '<i class="bos"></i>' : '<i><b style="--i:' + (i + bas) + '">' + kac(h) + '</b></i>'; }).join('');
  }
  /* 14 karakterden uzun ad iki satıra bölünür ve küçülür */
  function adSatirlari(ad) {
    var k = ad.split(' '); if (ad.length <= 14 || k.length < 2) return [ad];
    var y = Math.ceil(k.length / 2); return [k.slice(0, y).join(' '), k.slice(y).join(' ')];
  }
  function oynat(a) {
    var el = document.getElementById('splash'), html = document.documentElement, bitti;
    window.__splashDone = new Promise(function (r) { bitti = r; });
    if (!el || !a.oyna) { if (el) el.remove(); bitti(); return; }
    var n = 0, ad = adSatirlari(a.urun).map(function (s) { var h = '<span class="satir">' + harfler(s, n) + '</span>'; n += s.length; return h; }).join('');
    el.innerHTML = '<div class="g1"></div><div class="g2"></div><div class="vig"></div><div class="orta"><div class="halka"><div class="isik"></div>' +
      '<svg viewBox="0 0 200 200"><defs><linearGradient id="spG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8FA0FF"/><stop offset="1" stop-color="#C2B0FF"/></linearGradient>' +
      '<linearGradient id="spG2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--sp-accent2)"/><stop offset="1" style="stop-color:var(--sp-accent)"/></linearGradient></defs>' +
      '<circle class="iz" cx="100" cy="100" r="98"/><circle class="nokta" cx="100" cy="100" r="88" pathLength="100"/>' +
      '<circle class="dolan d1" cx="100" cy="100" r="98" pathLength="100" stroke="url(#spG1)"/><circle class="dolan d2" cx="100" cy="100" r="98" pathLength="100" stroke="url(#spG2)"/></svg>' +
      '<div class="kat"><img class="studyo" src="' + kac(a.studyoLogo) + '" alt="" fetchpriority="high"></div>' +
      '<div class="kat"><div class="ikon"><img src="' + kac(a.ikon) + '" alt=""></div></div></div>' +
      '<div class="isim"><div class="yazi y1">' + harfler(a.studyo, 0) + '</div><div class="yazi y2' + (a.urun.length > 14 ? ' uzun' : '') + '"><span class="ad">' + ad + '<span class="cizgi"></span></span></div></div>' +
      '<div class="etiket"><span>SOFTWARE STUDIO</span><u><i></i></u><em>0</em></div></div>';
    html.classList.add('sp-on');

    var az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dolan = el.querySelectorAll('.dolan'), cubuk = el.querySelector('.etiket u i'), sayi = el.querySelector('.etiket em'), etiket = el.querySelector('.etiket span');
    var S1 = 1600, GECIS = 600, S2 = 1800, TOPLAM = S1 + GECIS + S2;             /* 4 sn */
    var yuklendi = document.readyState === 'complete', oran = 0, son = performance.now(), kapandi = false, saat = [];
    addEventListener('load', function () { yuklendi = true; });
    saat.push(setTimeout(function () { yuklendi = true; }, 4000));
    saat.push(setTimeout(function () {                                            /* stüdyo çıkar, renkler ürüne döner */
      el.classList.add('s2'); etiket.classList.add('sol');
      saat.push(setTimeout(function () { etiket.textContent = a.studyo + ' PRESENTS'; etiket.classList.remove('sol'); }, 300));
    }, S1));
    saat.push(setTimeout(function () { el.classList.add('s3'); }, S1 + GECIS));   /* ürün ikonu ve adı gelir */

    function ciz() {
      dolan[0].style.strokeDashoffset = dolan[1].style.strokeDashoffset = (100 - oran * 100).toFixed(2);
      cubuk.style.setProperty('--p', oran.toFixed(3)); sayi.textContent = Math.round(oran * 100);
    }
    function kare(t) {                                                            /* baştan sona aynı hız */
      if (kapandi) return;
      oran = Math.min(yuklendi ? 1 : .97, oran + Math.max(0, t - son) / TOPLAM); son = t; ciz();
      if (oran < 1) requestAnimationFrame(kare); else setTimeout(kapat, 160);
    }
    requestAnimationFrame(kare);
    function kapat() {
      if (kapandi) return; kapandi = true; saat.forEach(clearTimeout); removeEventListener('keydown', tus);
      el.classList.add('out');
      setTimeout(function () {
        el.classList.add('iris'); void el.offsetWidth;
        requestAnimationFrame(function () { el.classList.add('open'); });
        html.classList.remove('sp-on'); bitti();
      }, az ? 200 : 480);
      setTimeout(function () { el.remove(); }, az ? 900 : 1900);
    }
    function gec() { if (kapandi) return; oran = 1; ciz(); kapat(); }
    function tus(e) { if (e.key === 'Escape' || e.key === 'Enter') gec(); }
    el.addEventListener('click', gec); addEventListener('keydown', tus);
  }
  window.Acilis = { oynat: oynat };
})();
