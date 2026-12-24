/* Dil seçici ve dil değişim efekti. Her sitede aynı dosya kullanılır, renkler dil-secici.css içindeki --ls-* değişkenlerinden gelir.

   var secici = DilSecici.kur({
     yer:    document.querySelector('.ls'),       // butonun geleceği boş <div class="ls"></div>
     yukle:  function (kod, tamam, hata) {},      // dil dosyasını getirir, hazır olunca tamam() çağırır
     uygula: function (kod) {},                   // sayfadaki metinleri, <html lang/dir> ve başlığı değiştirir, seçimi kaydeder
     acilinca: function () {}, kapaninca: function () {}   // isteğe bağlı: yumuşak kaydırmayı durdur / başlat
   });
   secici.guncelle('tr');                         // sayfa ilk açıldığında geçerli dili pencereye bildirir
*/
(function () {
  'use strict';
  /* kod, kendi adı, İngilizce adı */
  var DILLER = [['tr','Türkçe','Turkish'],['en','English','English'],['zh','中文','Chinese'],['ja','日本語','Japanese'],['ko','한국어','Korean'],
    ['ar','العربية','Arabic'],['fa','فارسی','Persian'],['th','ไทย','Thai'],['hi','हिन्दी','Hindi'],['vi','Tiếng Việt','Vietnamese'],
    ['id','Indonesia','Indonesian'],['ru','Русский','Russian'],['uk','Українська','Ukrainian'],['pl','Polski','Polish'],['cs','Čeština','Czech'],
    ['ro','Română','Romanian'],['de','Deutsch','German'],['fr','Français','French'],['es','Español','Spanish'],['it','Italiano','Italian'],
    ['pt','Português','Portuguese'],['nl','Nederlands','Dutch'],['sr','Srpski','Serbian']];
  /* pencere başlığı, arama kutusu, sonuç yok */
  var YAZI = {en:['Site language','Search languages','No match'],tr:['Site dili','Dil ara','Sonuç yok'],de:['Seitensprache','Sprache suchen','Kein Treffer'],
    fr:['Langue du site','Rechercher une langue','Aucun résultat'],es:['Idioma del sitio','Buscar idioma','Sin resultados'],it:['Lingua del sito','Cerca lingua','Nessun risultato'],
    pt:['Idioma do site','Pesquisar idioma','Nenhum resultado'],nl:['Taal van de site','Taal zoeken','Geen resultaat'],pl:['Język strony','Szukaj języka','Brak wyników'],
    cs:['Jazyk webu','Hledat jazyk','Nic nenalezeno'],ro:['Limba site-ului','Caută limba','Niciun rezultat'],ru:['Язык сайта','Поиск языка','Ничего не найдено'],
    uk:['Мова сайту','Пошук мови','Нічого не знайдено'],sr:['Jezik sajta','Pretraži jezike','Nema rezultata'],zh:['网站语言','搜索语言','无匹配结果'],
    ja:['サイトの言語','言語を検索','該当なし'],ko:['사이트 언어','언어 검색','결과 없음'],ar:['لغة الموقع','ابحث عن لغة','لا نتائج'],fa:['زبان سایت','جستجوی زبان','نتیجه‌ای نیست'],
    hi:['साइट की भाषा','भाषा खोजें','कोई परिणाम नहीं'],th:['ภาษาของเว็บไซต์','ค้นหาภาษา','ไม่พบ'],vi:['Ngôn ngữ trang','Tìm ngôn ngữ','Không có kết quả'],
    id:['Bahasa situs','Cari bahasa','Tidak ada hasil']};
  /* bu yazılar için ek font, yalnızca o dil seçilince iner */
  var FONT = {zh:'Noto+Sans+SC',ja:'Noto+Sans+JP',ko:'Noto+Sans+KR',ar:'Noto+Sans+Arabic',fa:'Noto+Sans+Arabic',th:'Noto+Sans+Thai',hi:'Noto+Sans+Devanagari'};
  var METIN = '[data-i18n],[data-i18n-html],[data-i18n-words]';
  var KURE = '<svg class="g" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z"/></svg>';
  var OK = '<svg class="c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var TIK = '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
  var ARA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  var fontVar = {};

  function sade(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i'); }
  function yeni(etiket, sinif, icerik) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (icerik) e.innerHTML = icerik; return e; }
  function fontYukle(kod) {
    var f = FONT[kod]; if (!f || fontVar[f]) return; fontVar[f] = 1;
    var l = yeni('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f + ':wght@400;500;600;700&display=swap';
    document.head.appendChild(l);
  }

  function kur(ayar) {
    var html = document.documentElement, kok = ayar.yer; if (!kok) return { guncelle: function () {} };
    var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches, gecerli = null, istenen = null, acik = false;

    kok.innerHTML = '<button type="button" class="ls-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="lsPanel">' + KURE + '<span class="ls-cur"></span>' + OK + '</button>';
    var btn = kok.firstChild, kodYazi = kok.querySelector('.ls-cur');
    var perde = yeni('div', 'ls-backdrop'), isik = yeni('div', 'ls-sweep');
    var panel = yeni('div', 'ls-panel', '<div class="ls-top"><span class="ls-title"></span><span class="ls-count">' + DILLER.length + '</span></div>' +
      '<label class="ls-find">' + ARA + '<input class="ls-search" type="search" autocomplete="off" spellcheck="false"></label><div class="ls-grid" role="listbox"></div>');
    panel.id = 'lsPanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('data-lenis-prevent', ''); perde.setAttribute('data-lenis-prevent', '');
    var baslik = panel.querySelector('.ls-title'), arama = panel.querySelector('.ls-search'), izgara = panel.querySelector('.ls-grid'), bos = yeni('div', 'ls-empty');
    /* pencere body'nin sonunda durur: üst menünün blur/transform'u fixed konumu bozmasın */
    [perde, panel, isik].forEach(function (e) { document.body.appendChild(e); });

    var kartlar = DILLER.map(function (d, i) {
      var b = yeni('button', 'ls-item', '<span class="ls-code">' + d[0].toUpperCase() + '</span><span class="ls-names"><b lang="' + d[0] + '" dir="auto">' + d[1] + '</b><i>' + d[2] + '</i></span>' + TIK);
      b.type = 'button'; b.setAttribute('role', 'option'); b.style.setProperty('--i', i);
      b.dataset.kod = d[0]; b.dataset.ara = sade(d.join(' '));
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
      b.addEventListener('click', function () { sec(d[0]); });
      izgara.appendChild(b); return b;
    });
    bos.hidden = true; izgara.appendChild(bos);
    function gorunen() { return kartlar.filter(function (b) { return !b.classList.contains('hide'); }); }

    function guncelle(kod) {
      gecerli = kod; istenen = kod; fontYukle(kod);
      var y = YAZI[kod] || YAZI.en, ad = (DILLER.filter(function (d) { return d[0] === kod; })[0] || ['', ''])[1];
      kodYazi.textContent = kod.toUpperCase(); btn.setAttribute('aria-label', y[0] + ': ' + ad);
      baslik.textContent = y[0]; baslik.lang = kod; panel.setAttribute('aria-label', y[0]);
      arama.placeholder = y[1]; arama.dir = 'auto'; arama.setAttribute('aria-label', y[1]); bos.textContent = y[2];
      kartlar.forEach(function (b) { var s = b.dataset.kod === kod; b.classList.toggle('on', s); b.setAttribute('aria-selected', String(s)); });
    }
    function suz() {
      var q = sade(arama.value.trim());
      kartlar.forEach(function (b) { b.classList.toggle('hide', !!q && b.dataset.ara.indexOf(q) < 0); });
      bos.hidden = gorunen().length > 0;
    }
    function ac(durum, odak) {
      if (durum === acik) return;
      acik = durum; kok.classList.toggle('open', durum); html.classList.toggle('ls-open', durum); btn.setAttribute('aria-expanded', String(durum));
      if (durum) {
        if (ayar.acilinca) ayar.acilinca();
        arama.value = ''; suz();
        var s = izgara.querySelector('.on'); if (s) izgara.scrollTop = Math.max(0, s.offsetTop - izgara.clientHeight / 2);
        /* dokunmatikte klavye açılmasın diye arama kutusuna değil seçili dile odaklan */
        void panel.offsetWidth; (matchMedia('(pointer:fine)').matches ? arama : s || arama).focus({ preventScroll: true });
      } else {
        if (ayar.kapaninca) ayar.kapaninca();
        if (odak !== false) btn.focus({ preventScroll: true });
      }
    }

    /* seçim: pencere kapanır, ışık iner, 180 ms sonra metin değişir, yeni metin bulanıktan nete gelir */
    function sec(kod) {
      ac(false); if (kod === gecerli) { istenen = kod; return; }
      istenen = kod; kok.classList.add('busy');
      ayar.yukle(kod, function () {
        if (istenen !== kod) return;
        kok.classList.remove('busy');
        if (azHareket) { ayar.uygula(kod); guncelle(kod); return; }
        isik.classList.remove('run'); void isik.offsetWidth; isik.classList.add('run');
        clearTimeout(sec.bitis); sec.bitis = setTimeout(function () { isik.classList.remove('run'); }, 950);
        setTimeout(function () { if (istenen !== kod) return; ayar.uygula(kod); guncelle(kod); netles(); }, 180);
      }, function () { if (istenen === kod) { istenen = gecerli; kok.classList.remove('busy'); } });
    }
    function netles() {
      document.querySelectorAll(METIN).forEach(function (e) {
        var r = e.getBoundingClientRect(); if (!r.width || r.bottom < -80 || r.top > innerHeight + 80 || !e.animate) return;
        /* yalnızca başlangıç karesi verilir, bitiş öğenin kendi görünümüdür */
        e.animate([{ opacity: 0, filter: 'blur(6px)' }, {}], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    }

    btn.addEventListener('click', function () { ac(!acik); });
    perde.addEventListener('click', function () { ac(false); });
    ['wheel', 'touchmove'].forEach(function (t) { perde.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false }); });
    arama.addEventListener('input', suz);
    document.addEventListener('keydown', function (e) {
      if (!acik) return;
      var l = gorunen(), i = l.indexOf(document.activeElement), sutun = getComputedStyle(izgara).gridTemplateColumns.split(' ').length;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ac(false); return; }
      if (e.key === 'Tab') { var f = [arama].concat(l), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; }
      if (e.key === 'Enter' && i < 0) { e.preventDefault(); if (l[0]) l[0].click(); return; }
      var adim = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: sutun, ArrowUp: -sutun }[e.key];
      if (!adim || (i < 0 && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      if (i < 0) { if (l[0]) l[0].focus(); return; }
      if (i + adim < 0) arama.focus(); else l[Math.min(i + adim, l.length - 1)].focus();
    }, true);
    return { guncelle: guncelle, ac: ac };
  }
  window.DilSecici = { kur: kur, diller: DILLER };
})();
