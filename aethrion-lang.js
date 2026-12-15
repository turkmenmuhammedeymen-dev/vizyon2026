/* AETHRION dil katmanı: sitedeki TÜM metni (dinamik içerik dahil) seçilen dile çevirir. Kaynak dil Türkçe.
 * Google Web Sitesi Çevirisi ile 100+ dil desteklenir; sağdan sola (RTL) diller için yön otomatik ayarlanır.
 * Dil seçimi tüm sayfalarda ortaktır (localStorage: aethrion_language). Tek bir sayfa-yazılım, her HTML'de yüklenir. */
(function (w, d) {
  'use strict';
  if (w.__aethrionLang) return; w.__aethrionLang = true;
  var KEY = 'aethrion_language', SRC = 'tr';
  var LANGS = [['tr', 'Türkçe'], ['en', 'English'], ['ar', 'العربية'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский'], ['pt', 'Português'], ['it', 'Italiano'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['uk', 'Українська'], ['zh-CN', '简体中文'], ['zh-TW', '繁體中文'], ['ja', '日本語'], ['ko', '한국어'], ['hi', 'हिन्दी'], ['bn', 'বাংলা'], ['ur', 'اردو'], ['fa', 'فارسی'], ['iw', 'עברית'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['tl', 'Filipino'], ['sv', 'Svenska'], ['no', 'Norsk'], ['da', 'Dansk'], ['fi', 'Suomi'], ['el', 'Ελληνικά'], ['cs', 'Čeština'], ['sk', 'Slovenčina'], ['hu', 'Magyar'], ['ro', 'Română'], ['bg', 'Български'], ['sr', 'Српски'], ['hr', 'Hrvatski'], ['bs', 'Bosanski'], ['sl', 'Slovenščina'], ['mk', 'Македонски'], ['sq', 'Shqip'], ['lt', 'Lietuvių'], ['lv', 'Latviešu'], ['et', 'Eesti'], ['be', 'Беларуская'], ['ka', 'ქართული'], ['hy', 'Հայերեն'], ['az', 'Azərbaycanca'], ['kk', 'Қазақша'], ['uz', 'Oʻzbekcha'], ['ky', 'Кыргызча'], ['tg', 'Тоҷикӣ'], ['tk', 'Türkmençe'], ['mn', 'Монгол'], ['tt', 'Татарча'], ['ug', 'ئۇيغۇرچە'], ['ku', 'Kurdî'], ['ps', 'پښتو'], ['sd', 'سنڌي'], ['ne', 'नेपाली'], ['si', 'සිංහල'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['mr', 'मराठी'], ['gu', 'ગુજરાતી'], ['pa', 'ਪੰਜਾਬੀ'], ['or', 'ଓଡ଼ିଆ'], ['my', 'မြန်မာ'], ['km', 'ខ្មែរ'], ['lo', 'ລາວ'], ['af', 'Afrikaans'], ['sw', 'Kiswahili'], ['am', 'አማርኛ'], ['ha', 'Hausa'], ['ig', 'Igbo'], ['yo', 'Yorùbá'], ['zu', 'isiZulu'], ['xh', 'isiXhosa'], ['sn', 'chiShona'], ['st', 'Sesotho'], ['so', 'Soomaali'], ['mg', 'Malagasy'], ['ny', 'Chichewa'], ['rw', 'Kinyarwanda'], ['is', 'Íslenska'], ['ga', 'Gaeilge'], ['cy', 'Cymraeg'], ['gd', 'Gàidhlig'], ['eu', 'Euskara'], ['ca', 'Català'], ['gl', 'Galego'], ['mt', 'Malti'], ['lb', 'Lëtzebuergesch'], ['fy', 'Frysk'], ['co', 'Corsu'], ['eo', 'Esperanto'], ['la', 'Latina'], ['jw', 'Basa Jawa'], ['su', 'Basa Sunda'], ['ceb', 'Cebuano'], ['haw', 'ʻŌlelo Hawaiʻi'], ['hmn', 'Hmong'], ['mi', 'Māori'], ['sm', 'Gagana Samoa'], ['ht', 'Kreyòl Ayisyen'], ['yi', 'ייִדיש']];
  var RTL = { ar: 1, iw: 1, fa: 1, ur: 1, ps: 1, sd: 1, ug: 1, yi: 1, ku: 0 };
  var loaded = false, loading = false, current = SRC;
  function known(l) { return LANGS.some(function (x) { return x[0] === l; }); }
  function saved() { try { var l = w.localStorage.getItem(KEY); if (l === 'he') l = 'iw'; return known(l) ? l : SRC; } catch (e) { return SRC; } }
  function save(l) { try { w.localStorage.setItem(KEY, l); } catch (e) { } }
  function setCookie(l) {
    var v = l === SRC ? '' : '/' + SRC + '/' + l, host = w.location.hostname, exp = l === SRC ? 'Thu, 01 Jan 1970 00:00:00 GMT' : '';
    var base = 'googtrans=' + v + (exp ? ';expires=' + exp : '') + ';path=/';
    try { d.cookie = base; d.cookie = base + ';domain=' + host; if (host.split('.').length > 1) d.cookie = base + ';domain=.' + host.replace(/^www\./, ''); } catch (e) { }
  }
  function direction(l) { d.documentElement.setAttribute('dir', RTL[l] ? 'rtl' : 'ltr'); d.documentElement.setAttribute('data-ae-lang', l); if (l !== SRC) { /* Google lang özniteliğini kendisi günceller */ } else d.documentElement.setAttribute('lang', SRC); }
  function css() {
    if (d.getElementById('aeLangCss')) return;
    var s = d.createElement('style'); s.id = 'aeLangCss';
    s.textContent = 'body{top:0!important}.skiptranslate iframe,.goog-te-banner-frame,#goog-gt-tt,.goog-te-balloon-frame{display:none!important}.goog-text-highlight{background:none!important;box-shadow:none!important}#google_translate_element{position:absolute;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none}' +
      'body.logged-in-user #aeLangBtn,body.ae-shell-on #aeLangBtn{bottom:68px!important}' +
      '#aeLangBtn{position:fixed;left:12px;bottom:12px;z-index:2147482000;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid rgba(89,175,161,.45);background:rgba(3,29,24,.92);color:#fff;font:600 13px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 18px rgba(5,13,12,.35)}html[dir=rtl] #aeLangBtn{left:auto;right:12px}' +
      '#aeLangModal{position:fixed;inset:0;z-index:2147483200;background:rgba(0,12,8,.72);display:none;align-items:center;justify-content:center;padding:16px}#aeLangModal.on{display:flex}#aeLangBox{width:min(640px,100%);max-height:86vh;display:flex;flex-direction:column;background:#041f1b;color:#e2f5f1;border:1px solid #005d52;border-radius:16px;padding:16px;font:500 14px/1.4 system-ui,sans-serif}#aeLangBox h3{margin:0 0 10px;font-size:16px}#aeLangQ{padding:10px 12px;border-radius:10px;border:1px solid #005d52;background:#001411;color:#fff;font:inherit;margin-bottom:10px}#aeLangList{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}#aeLangList button{padding:9px 10px;border-radius:9px;border:1px solid #005047;background:#0a2924;color:#fff;cursor:pointer;text-align:start;font:inherit}#aeLangList button.on{background:#007f6e;border-color:#339e90}#aeLangBox small{opacity:.65;margin-top:8px}';
    d.head.appendChild(s);
  }
  function protect() {
    try { d.querySelectorAll('code,pre,kbd,samp,.logo-text,[data-notranslate]').forEach(function (e) { e.classList.add('notranslate'); e.setAttribute('translate', 'no'); }); } catch (e) { }
  }
  function combo() { return d.querySelector('select.goog-te-combo'); }
  function load(cb) {
    if (loaded) return cb && cb(); if (cb) (load.q = load.q || []).push(cb); if (loading) return; loading = true;
    var h = d.getElementById('google_translate_element'); if (!h) { h = d.createElement('div'); h.id = 'google_translate_element'; d.body.appendChild(h); }
    w.aeGoogleInit = function () {
      try { new w.google.translate.TranslateElement({ pageLanguage: SRC, autoDisplay: false, layout: 0 }, 'google_translate_element'); } catch (e) { }
      var n = 0; (function wait() { if (combo()) { loaded = true; loading = false; (load.q || []).forEach(function (f) { f(); }); load.q = []; } else if (n++ < 80) w.setTimeout(wait, 150); else loading = false; })();
    };
    var s = d.createElement('script'); s.async = true; s.src = 'https://translate.google.com/translate_a/element.js?cb=aeGoogleInit'; s.onerror = function () { loading = false; }; d.head.appendChild(s);
  }
  function isTranslated() { var c = d.documentElement.classList; return c.contains('translated-ltr') || c.contains('translated-rtl'); }
  function cleanTranslated() {
    if (current !== SRC) return;
    var h = d.documentElement;
    h.classList.remove('translated-ltr', 'translated-rtl'); h.removeAttribute('dir'); h.setAttribute('lang', SRC);
    d.body.classList.remove('translated-ltr', 'translated-rtl'); d.body.style.top = '';
    var f = d.querySelector('iframe.goog-te-banner-frame'); if (f && f.parentNode) f.parentNode.style.display = 'none';
  }
  // Sayfayı YENİLEMEDEN orijinal (Türkçe) metne döner.
  function restoreOriginal() {
    if (!isTranslated() && !(loaded && combo())) { direction(SRC); return; }
    var c = combo();
    if (c) {
      var has = Array.prototype.some.call(c.options, function (o) { return o.value === SRC; });
      c.value = has ? SRC : '';
      c.dispatchEvent(new Event('change'));
    }
    try {
      var fr = d.querySelector('iframe.goog-te-banner-frame'), doc = fr && (fr.contentDocument || fr.contentWindow.document);
      var btn = doc && doc.querySelector('button[id$="restore"], .goog-close-link'); if (btn) btn.click();
    } catch (e) { }
    w.setTimeout(function () { direction(SRC); }, 300);
    // Yenileme YOK: Google geri almazsa DOM'u kendimiz temizleriz.
    w.setTimeout(function () { cleanTranslated(); }, 1200);
  }
  function apply(l) {
    current = l; save(l); setCookie(l); direction(l); syncSelects(l); markModal(l);
    if (l === SRC) { restoreOriginal(); return; }
    css(); protect();
    load(function () { var c = combo(); if (!c) return; c.value = l; c.dispatchEvent(new Event('change')); w.setTimeout(function () { direction(l); }, 600); });
  }
  function syncSelects(l) {
    d.querySelectorAll('select#languageSelect,select#settingsLanguageSelect,select#aeSettingsLanguage').forEach(function (s) {
      if (!s.getAttribute('data-ae-full')) { s.innerHTML = LANGS.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join(''); s.setAttribute('data-ae-full', '1'); s.classList.add('notranslate'); s.setAttribute('translate', 'no'); }
      if (s.value !== l) s.value = l;
    });
    var b = d.getElementById('aeLangBtn'); if (b) { var t = b.querySelector('b'); if (t && t.textContent !== l.toUpperCase()) t.textContent = l.toUpperCase(); }
  }
  function markModal(l) { d.querySelectorAll('#aeLangList button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-l') === l); }); }
  function ui() {
    if (d.getElementById('aeLangBtn')) return; css();
    var b = d.createElement('button'); b.id = 'aeLangBtn'; b.type = 'button'; b.className = 'notranslate'; b.setAttribute('translate', 'no'); b.setAttribute('aria-label', 'Language'); b.innerHTML = '🌐 <b>' + current.toUpperCase() + '</b>';
    var m = d.createElement('div'); m.id = 'aeLangModal'; m.className = 'notranslate'; m.setAttribute('translate', 'no'); m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div id="aeLangBox"><h3>🌐 Language · Dil · اللغة</h3><input id="aeLangQ" type="search" placeholder="Search / Ara / بحث" autocomplete="off"><div id="aeLangList">' + LANGS.map(function (x) { return '<button type="button" data-l="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><small>Çeviri otomatiktir · Machine translation · ترجمة آلية</small></div>';
    d.body.appendChild(b); d.body.appendChild(m);
    b.onclick = function () { m.classList.add('on'); var q = m.querySelector('#aeLangQ'); q.value = ''; filter(''); q.focus(); };
    m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('on'); var x = e.target.closest && e.target.closest('button[data-l]'); if (x) { m.classList.remove('on'); apply(x.getAttribute('data-l')); } });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') m.classList.remove('on'); });
    m.querySelector('#aeLangQ').addEventListener('input', function () { filter(this.value); });
    markModal(current); syncSelects(current);
  }
  function filter(q) { q = String(q || '').toLowerCase(); d.querySelectorAll('#aeLangList button').forEach(function (b) { b.style.display = !q || b.textContent.toLowerCase().indexOf(q) !== -1 || b.getAttribute('data-l').toLowerCase().indexOf(q) !== -1 ? '' : 'none'; }); }
  function set(l) { if (l === 'he') l = 'iw'; apply(known(l) ? l : SRC); }
  // Eski sayfa kodu bu fonksiyonları yeniden atasa bile bizimkiler kalır.
  ['changeLanguage', 'applyTranslations'].forEach(function (n) { try { Object.defineProperty(w, n, { configurable: true, get: function () { return function (l) { set(l || saved()); }; }, set: function () { } }); } catch (e) { } });
  w.aethrionSetLanguage = set; w.aethrionLanguages = LANGS;
  function boot() {
    current = saved(); ui(); direction(current); syncSelects(current);
    var busy = false, tm = 0; var mo = new MutationObserver(function () { if (busy) return; w.clearTimeout(tm); tm = w.setTimeout(function () { busy = true; try { syncSelects(current); protect(); } finally { w.setTimeout(function () { busy = false; }, 0); } }, 200); }); mo.observe(d.body, { childList: true, subtree: true });
    if (current !== SRC) { setCookie(current); css(); protect(); load(function () { var c = combo(); if (c && c.value !== current) { c.value = current; c.dispatchEvent(new Event('change')); } }); } else setCookie(SRC);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
