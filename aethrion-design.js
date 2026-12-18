/* Tasarım seçici: KLASİK | ULTRA (EMSYLLIS ailesi ortak). Seçim localStorage'da saklanır ve sitenin tüm sayfalarına uygulanır (html[data-design]).
 * Marka ayarı: window.ULTRA_CFG { key, engine, theme (false: yalnızca koyu site), inline:[seçici,...], css }. */
(function (w, d) {
  'use strict';
  if (w.AethrionDesign) return;
  var U = w.ULTRA_CFG || {}, KEY = U.key || 'aethrion_design', PREV = U.key ? KEY + '_theme_prev' : 'aethrion_theme_prev', THEME = U.theme !== false, html = d.documentElement, loaded = false;
  var ENGINE = U.engine || './aethrion-ultra.js?v=20261218-u2';
  var INLINE = U.inline || ['section.hero', '#aeHomeV7 .aeh-hero'];
  var NAVS = U.nav || [];
  function get() { try { return w.localStorage.getItem(KEY) === 'ultra' ? 'ultra' : 'classic'; } catch (_) { return html.getAttribute('data-design') === 'ultra' ? 'ultra' : 'classic'; } }
  function store(k, v) { try { if (v == null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v); } catch (_) {} }
  function readStore(k) { try { return w.localStorage.getItem(k); } catch (_) { return null; } }
  function curTheme() { return html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function setTheme(t) {
    if (!THEME) return;
    if (typeof w.aethrionSetTheme === 'function') { w.aethrionSetTheme(t); return; }
    html.setAttribute('data-theme', t); html.setAttribute('data-ae-theme', t); html.style.colorScheme = t; store('aethrion_theme', t);
  }
  function loadEngine() {
    if (loaded || d.getElementById('aeUltraJs')) { loaded = true; return; } loaded = true;
    var s = d.createElement('script'); s.id = 'aeUltraJs'; s.src = ENGINE; s.defer = true; (d.head || html).appendChild(s);
  }
  function sync() {
    var m = get();
    d.querySelectorAll('.ae-ds button[data-d]').forEach(function (b) { var on = b.getAttribute('data-d') === m; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on); });
  }
  function cssSwap(m) {
    (U.disableCss || []).forEach(function (sub) { d.querySelectorAll('link[rel="stylesheet"]').forEach(function (l) { if ((l.getAttribute('href') || '').indexOf(sub) > -1) l.disabled = (m === 'ultra'); }); });
  }
  function ev(m, user) { try { w.dispatchEvent(new CustomEvent('aethrion:design', { detail: { mode: m, user: !!user } })); } catch (_) {} }
  function apply(m, fromUser) {
    m = m === 'ultra' ? 'ultra' : 'classic';
    if (m === 'ultra') {
      if (THEME && readStore(PREV) == null) store(PREV, curTheme());
      html.setAttribute('data-design', 'ultra'); store(KEY, 'ultra'); setTheme('dark'); loadEngine();
    } else {
      html.setAttribute('data-design', 'classic'); store(KEY, 'classic');
      var p = readStore(PREV); store(PREV, null); if (THEME && (p === 'light' || p === 'dark')) setTheme(p);
    }
    cssSwap(m); sync(); ev(m, fromUser);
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
  function fit() {
    var ok = false, n = d.querySelector('.ae-ds-nav');
    if (n) { var r = n.getBoundingClientRect(); ok = r.width > 20 && r.height > 10 && r.left >= 0 && r.right <= (w.innerWidth || 9999) - 2 && r.top >= 0 && r.bottom < 140; }
    html.classList.toggle('ae-ds-has-nav', ok);
  }
  w.addEventListener('resize', function () { w.clearTimeout(fit.t); fit.t = w.setTimeout(fit, 150); });
  function mount() {
    if (!d.body) return;
    if (!d.getElementById('aeDesignSwitch')) { var f = make('ae-ds-fixed'); f.id = 'aeDesignSwitch'; d.body.appendChild(f); }
    INLINE.forEach(function (sel, i) {
      var host = d.querySelector(sel);
      if (host && !host.querySelector('.ae-ds-inline')) { var a = make('ae-ds-inline'); a.setAttribute('data-where', i ? 'home' : 'landing'); (host.querySelector('.hero-content') || host).appendChild(a); }
    });
    NAVS.forEach(function (sel) {
      var end = /!end$/.test(sel), host = d.querySelector(sel.replace(/!end$/, ''));
      if (host && !host.querySelector('.ae-ds-nav')) { var n = make('ae-ds-nav'); if (end) host.appendChild(n); else host.insertBefore(n, host.firstChild); }
    });
    fit();
    sync();
  }
  w.AethrionDesign = { get: get, set: function (m) { apply(m, true); }, mount: mount };
  function boot() {
    mount();
    if (get() === 'ultra') { html.setAttribute('data-design', 'ultra'); setTheme('dark'); loadEngine(); } else html.setAttribute('data-design', 'classic');
    cssSwap(get()); sync();
    try { new MutationObserver(function () { w.clearTimeout(boot.t); boot.t = w.setTimeout(mount, 120); }).observe(d.body, { childList: true, subtree: true }); } catch (_) {}
    w.addEventListener('storage', function (e) { if (e.key === KEY) { html.setAttribute('data-design', get()); sync(); if (get() === 'ultra') loadEngine(); ev(get(), false); } });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
