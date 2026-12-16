/* AETHRION tasarım seçici: KLASİK | ULTRA. Seçim localStorage 'aethrion_design' anahtarında saklanır ve tüm sayfalara uygulanır
 * (html[data-design]). ULTRA koyu sinematik tasarımdır; açılırken mevcut tema hatırlanır, KLASİK'e dönünce geri yüklenir.
 * Seçici: tüm sayfalarda alt ortada sabit; ayrıca karşılama (misafir) ve giriş sonrası ana ekranda satır içi. */
(function (w, d) {
  'use strict';
  if (w.AethrionDesign) return;
  var KEY = 'aethrion_design', PREV = 'aethrion_theme_prev', html = d.documentElement, loaded = false;
  function get() { try { return w.localStorage.getItem(KEY) === 'ultra' ? 'ultra' : 'classic'; } catch (_) { return html.getAttribute('data-design') === 'ultra' ? 'ultra' : 'classic'; } }
  function store(k, v) { try { if (v == null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v); } catch (_) {} }
  function readStore(k) { try { return w.localStorage.getItem(k); } catch (_) { return null; } }
  function curTheme() { return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(t) {
    if (typeof w.aethrionSetTheme === 'function') { w.aethrionSetTheme(t); return; }
    html.setAttribute('data-theme', t); html.setAttribute('data-ae-theme', t); html.style.colorScheme = t; store('aethrion_theme', t);
  }
  function loadEngine() {
    if (loaded || d.getElementById('aeUltraJs')) { loaded = true; return; } loaded = true;
    var s = d.createElement('script'); s.id = 'aeUltraJs'; s.src = './aethrion-ultra.js?v=20261216-u1'; s.defer = true; (d.head || html).appendChild(s);
  }
  function sync() {
    var m = get();
    d.querySelectorAll('.ae-ds button[data-d]').forEach(function (b) { var on = b.getAttribute('data-d') === m; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on); });
  }
  function apply(m, fromUser) {
    m = m === 'ultra' ? 'ultra' : 'classic';
    if (m === 'ultra') {
      if (readStore(PREV) == null && html.getAttribute('data-design') !== 'ultra') store(PREV, curTheme());
      else if (readStore(PREV) == null) store(PREV, curTheme());
      html.setAttribute('data-design', 'ultra'); store(KEY, 'ultra'); setTheme('dark'); loadEngine();
    } else {
      html.setAttribute('data-design', 'classic'); store(KEY, 'classic');
      var p = readStore(PREV); store(PREV, null); if (p === 'light' || p === 'dark') setTheme(p);
    }
    sync();
    try { w.dispatchEvent(new CustomEvent('aethrion:design', { detail: { mode: m, user: !!fromUser } })); } catch (_) {}
  }
  function make(cls) {
    var g = d.createElement('div'); g.className = 'ae-ds ae-keep ' + cls; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Tasarım seçimi');
    var l = d.createElement('span'); l.className = 'ae-ds-l'; l.textContent = 'TASARIM'; g.appendChild(l);
    [['classic', 'Klasik'], ['ultra', 'ULTRA']].forEach(function (x) {
      var b = d.createElement('button'); b.type = 'button'; b.setAttribute('data-d', x[0]); b.textContent = x[1];
      b.addEventListener('click', function () { apply(x[0], true); }); g.appendChild(b);
    });
    return g;
  }
  function mount() {
    if (!d.body) return;
    if (!d.getElementById('aeDesignSwitch')) { var f = make('ae-ds-fixed'); f.id = 'aeDesignSwitch'; d.body.appendChild(f); }
    var hero = d.querySelector('section.hero');
    if (hero && !hero.querySelector('.ae-ds-inline')) { var a = make('ae-ds-inline'); a.setAttribute('data-where', 'landing'); var c = hero.querySelector('.hero-content') || hero; c.appendChild(a); }
    var home = d.querySelector('#aeHomeV7 .aeh-hero');
    if (home && !home.querySelector('.ae-ds-inline')) { var b2 = make('ae-ds-inline'); b2.setAttribute('data-where', 'home'); home.appendChild(b2); }
    sync();
  }
  w.AethrionDesign = { get: get, set: function (m) { apply(m, true); }, mount: mount };
  function boot() {
    mount();
    if (get() === 'ultra') { html.setAttribute('data-design', 'ultra'); loadEngine(); } else html.setAttribute('data-design', 'classic');
    sync();
    try { new MutationObserver(function () { w.clearTimeout(boot.t); boot.t = w.setTimeout(mount, 120); }).observe(d.body, { childList: true, subtree: true }); } catch (_) {}
    w.addEventListener('storage', function (e) { if (e.key === KEY) { html.setAttribute('data-design', get()); sync(); if (get() === 'ultra') loadEngine(); try { w.dispatchEvent(new CustomEvent('aethrion:design', { detail: { mode: get() } })); } catch (_) {} } });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
