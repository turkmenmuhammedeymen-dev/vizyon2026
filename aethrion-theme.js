/* AETHRION tema: açık (mevcut görünüm) ve koyu (tam siyah, okunaklı). Tek kaynak: localStorage aethrion_theme. Tüm sayfalarda ortak. */
(function (w, d) {
  'use strict';
  if (w.__aethrionTheme) return; w.__aethrionTheme = true;
  var KEY = 'aethrion_theme', H = d.documentElement, cur = 'light', lock = false;
  var ICON_SUN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8z"/></svg>';
  function norm(v) { return v === 'dark' ? 'dark' : 'light'; }
  function system() { try { return (w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'; } catch (e) { return 'light'; } }
  function saved() { try { var v = w.localStorage.getItem(KEY); if (v === 'dark' || v === 'light') return v; } catch (e) { } return system(); }
  function paint(t) {
    lock = true; cur = t;
    H.setAttribute('data-ae-theme', t);
    H.setAttribute('data-theme', t);
    if (d.body) { d.body.classList.toggle('dark-theme', t === 'dark'); d.body.classList.remove('light-theme'); d.body.removeAttribute('data-theme'); if (t === 'dark') { d.body.style.removeProperty('background-color'); d.body.style.removeProperty('background-image'); } }
    d.querySelectorAll('.theme-toggle-btn').forEach(function (b) { if (b.getAttribute('data-ae-ic') !== t) { b.innerHTML = t === 'dark' ? ICON_SUN : ICON_MOON; b.setAttribute('data-ae-ic', t); } b.setAttribute('title', t === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'); b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); });
    d.querySelectorAll('#aeSettingsTheme').forEach(function (s) { if (s.value !== t) s.value = t; });
    var m = d.querySelector('meta[name="theme-color"]'); if (m) { if (!m.getAttribute('data-ae-light')) m.setAttribute('data-ae-light', m.getAttribute('content') || ''); m.setAttribute('content', t === 'dark' ? '#06100e' : '#f2f7f5'); }
    w.setTimeout(function () { lock = false; }, 0);
    if (t === 'dark') { w.setTimeout(function () { schedule(d.body); }, 80); w.setTimeout(function () { schedule(d.body); }, 2500); } else { unfix(); if (d.body) { d.body.style.removeProperty('background-color'); d.body.style.removeProperty('background-image'); } }
  }

  // ---- Koyu temada çalışma zamanı okunabilirlik düzeltici: açık zeminli kutuları karartır, düşük kontrastlı yazıyı açar.
  var SKIP = { SCRIPT: 1, STYLE: 1, IMG: 1, VIDEO: 1, CANVAS: 1, SVG: 1, IFRAME: 1, OPTION: 1, LINK: 1, META: 1, NOSCRIPT: 1, PATH: 1, SOURCE: 1, BR: 1 };
  function rgb(c) { var m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return null; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] === undefined ? 1 : +m[3] }; }
  function lum(c) { function f(v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); } return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
  function over(t, b) { var a = t.a + b.a * (1 - t.a); if (!a) return { r: 0, g: 0, b: 0, a: 0 }; return { r: (t.r * t.a + b.r * b.a * (1 - t.a)) / a, g: (t.g * t.a + b.g * b.a * (1 - t.a)) / a, b: (t.b * t.a + b.b * b.a * (1 - t.a)) / a, a: a }; }
  function sat(c) { return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b); }
  function gradLight(img) { var m = String(img).match(/rgba?\([^)]*\)/g); if (!m || String(img).indexOf('url(') !== -1) return false; var L = 0, n = 0; m.forEach(function (x) { var c = rgb(x); if (c && c.a > .5) { L += lum(c); n++; } }); return n > 0 && L / n > .45; }
  function bgOf(e) { var layers = [], n = e; while (n && n.nodeType === 1) { var cs = w.getComputedStyle(n), c = rgb(cs.backgroundColor); if (c && c.a > 0) layers.push(c); if (c && c.a >= 1) break; n = n.parentElement; } var base = { r: 0, g: 0, b: 0, a: 1 }; if (layers.length && layers[layers.length - 1].a >= 1) base = layers.pop(); var out = base; for (var i = layers.length - 1; i >= 0; i--) out = over(layers[i], out); return out; }
  function setImp(e, k, v, mark) { if (!e.hasAttribute(mark)) e.setAttribute(mark, e.style.getPropertyValue(k) || ' '); e.style.setProperty(k, v, 'important'); }
  var LV = ['#0d1c19', '#112623', '#16302c'], LL = [.0107, .0173, .0275];
  function surfaceFor(e) { var p = e.parentElement, pl = p ? lum(bgOf(p)) : .005; for (var i = 0; i < LL.length; i++) { if (LL[i] > pl + .0035) return LV[i]; } return LV[LV.length - 1]; }
  function fixNode(e) {
    if (SKIP[e.tagName] || e.closest('#aeLangModal,#aeLangBtn,#aeThemeBtn,.ae-keep')) return;
    var cs = w.getComputedStyle(e); if (cs.display === 'none') return;
    var bg = rgb(cs.backgroundColor);
    if (bg && bg.a > .6 && lum(bg) > .42 && sat(bg) < 90) { setImp(e, 'background-color', surfaceFor(e), 'data-ae-ob'); if (cs.backgroundImage !== 'none' && String(cs.backgroundImage).indexOf('url(') === -1) setImp(e, 'background-image', 'none', 'data-ae-oi'); }
    else if (cs.backgroundImage !== 'none' && gradLight(cs.backgroundImage)) { setImp(e, 'background-image', 'none', 'data-ae-oi'); setImp(e, 'background-color', surfaceFor(e), 'data-ae-ob'); }
  }
  function fixText(e) {
    if (SKIP[e.tagName] || e.closest('#aeLangModal,#aeLangBtn,#aeThemeBtn,.ae-keep')) return;
    var has = false, k = e.firstChild; while (k) { if (k.nodeType === 3 && k.textContent.trim().length > 1) { has = true; break; } k = k.nextSibling; }
    if (!has && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.tagName)) return;
    var cs = w.getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    var fg = rgb(cs.color); if (!fg) return;
    if (cs.backgroundImage !== 'none' && cs.backgroundImage.indexOf('url(') !== -1) return;
    var bg = bgOf(e), f = over(fg, bg), a = lum(f), b = lum(bg), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < 3.8 && b < .35) setImp(e, 'color', e.tagName === 'A' ? '#6ae6d6' : '#e8f3f0', 'data-ae-oc');
    if (cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color && rgb(cs.webkitTextFillColor) && lum(over(rgb(cs.webkitTextFillColor), bg)) < .15 && b < .35) setImp(e, '-webkit-text-fill-color', 'currentColor', 'data-ae-of');
  }
  function unfix() {
    [['data-ae-ob', 'background-color'], ['data-ae-oi', 'background-image'], ['data-ae-oc', 'color'], ['data-ae-of', '-webkit-text-fill-color']].forEach(function (p) {
      d.querySelectorAll('[' + p[0] + ']').forEach(function (e) { var o = e.getAttribute(p[0]); e.removeAttribute(p[0]); if (o && o.trim()) e.style.setProperty(p[1], o.trim()); else e.style.removeProperty(p[1]); });
    });
  }
  var queue = [], running = false;
  function pump() {
    if (cur !== 'dark') { running = false; queue = []; return; }
    var n = 0; while (queue.length && n < 1200) { var e = queue.shift(); if (e.isConnected) fixNode(e); n++; }
    if (queue.length) { w.setTimeout(pump, 4); return; }
    // yazı geçişi (arka planlar bittikten sonra)
    var t = pump.texts || []; pump.texts = [];
    var i = 0; (function tx() { var k = 0; while (i < t.length && k < 900) { if (t[i].isConnected) fixText(t[i]); i++; k++; } if (i < t.length) w.setTimeout(tx, 4); else running = false; })();
  }
  function schedule(root) {
    if (cur !== 'dark' || !root) return;
    var list = root.nodeType === 1 ? [root].concat([].slice.call(root.querySelectorAll('*'))) : [].slice.call(root.querySelectorAll ? root.querySelectorAll('*') : []);
    queue = queue.concat(list); pump.texts = (pump.texts || []).concat(list);
    if (!running) { running = true; w.setTimeout(pump, 30); }
  }
  var pend = [], pt = 0;
  new MutationObserver(function (ms) {
    if (cur !== 'dark') return;
    ms.forEach(function (m) { m.addedNodes && m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !(n.id === 'aeLangModal')) pend.push(n); }); });
    if (!pend.length) return; w.clearTimeout(pt); pt = w.setTimeout(function () { var p = pend; pend = []; p.forEach(schedule); }, 120);
  }).observe(d.documentElement, { childList: true, subtree: true });
  var rt = 0; w.addEventListener('resize', function () { }, { passive: true });
  w.__aethrionThemeFix = function () { if (cur === 'dark') schedule(d.body); };

  function set(t) { t = norm(t); try { w.localStorage.setItem(KEY, t); } catch (e) { } paint(t); }
  function toggle() { set(cur === 'dark' ? 'light' : 'dark'); }
  ['toggleTheme', 'applyTheme'].forEach(function (n) { try { Object.defineProperty(w, n, { configurable: true, get: function () { return n === 'toggleTheme' ? toggle : function () { paint(saved()); }; }, set: function () { } }); } catch (e) { } });
  w.aethrionSetTheme = set;
  function floatBtn() {
    if (d.getElementById('aeThemeBtn') || !d.body) return;
    // Sayfada zaten üst menü düğmesi varsa, yüzen düğme yalnızca giriş yapılmış ekranda (menü gizliyken) görünür.
    var hasNav = !!d.querySelector('.theme-toggle-btn,.nav-theme-btn');
    var b = d.createElement('button'); b.id = 'aeThemeBtn'; b.type = 'button'; b.className = 'theme-toggle-btn notranslate' + (hasNav ? ' ae-login-only' : ''); b.setAttribute('translate', 'no'); b.onclick = toggle;
    b.style.cssText = 'position:fixed;left:84px;bottom:12px;z-index:2147482000;width:38px;height:38px;border-radius:999px;border:1px solid var(--ax-line2,#2b4f47);background:var(--ax-surface,#0d1c19);color:var(--ax-ink,#e8f3f0);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:var(--ax-shadow,0 4px 18px rgba(5,13,12,.35))';
    d.body.appendChild(b); paint(cur);
  }
  w.setTimeout(floatBtn, 600);
  // Başka kod data-theme'i doğrudan değiştirirse (ayarlar penceresi vb.) kaydet ve normalize et.
  new MutationObserver(function () { if (lock) return; var a = H.getAttribute('data-theme'), want = a === 'dark' ? 'dark' : (a === 'light' ? 'light' : cur); if (want !== cur || (a === 'light')) set(want); }).observe(H, { attributes: true, attributeFilter: ['data-theme'] });
  w.addEventListener('storage', function (e) { if (e.key === KEY) paint(saved()); });
  paint(saved());
  function late() { paint(saved()); } if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', late); else late();
  w.setTimeout(late, 1500);
  new MutationObserver(function () { var b = d.querySelector('.theme-toggle-btn'); if (b && b.getAttribute('aria-pressed') !== (cur === 'dark' ? 'true' : 'false')) paint(cur); }).observe(d.documentElement, { childList: true, subtree: true });
})(window, document);
