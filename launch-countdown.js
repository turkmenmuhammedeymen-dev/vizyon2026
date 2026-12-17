/* RESMİ AÇILIŞ SAYACI — 1 Ocak 2027 00:00 (Türkiye saati, UTC+03:00). Kuruluş: 15 Şubat 2026.
 * Kendi içinde çalışır (stil dahil), bağımlılık yok. Kullanım:
 *   <div data-launch-countdown data-brand="AETHRION" data-accent="#3dd6c3"></div>
 * Otomatik yerleştirme: window.LAUNCH_AUTO = [{ sel: '#aeHomeV7 .aeh-hero', where: 'append', variant: 'bar' }]
 * Güvenlik: yalnızca sabit metin ve sayılar; kullanıcı verisi işlenmez (textContent). */
(function (w, d) {
  'use strict';
  if (w.AethrionLaunch) return;
  var TARGET = Date.parse('2027-01-01T00:00:00+03:00'), FOUNDED = '15 Şubat 2026';
  var CSS = '.lc{--lc-a:#22d3a6;position:relative;box-sizing:border-box;margin:18px auto;max-width:880px;padding:18px 20px 16px;border:1px solid color-mix(in srgb,var(--lc-a) 45%,transparent);border-radius:14px;background:linear-gradient(135deg,rgba(4,16,14,.9),rgba(3,10,9,.92));color:#e8f3f0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;box-shadow:0 0 44px -18px var(--lc-a),inset 0 0 0 1px rgba(255,255,255,.03);overflow:hidden}' +
    '.lc::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 90% at 50% 0,color-mix(in srgb,var(--lc-a) 20%,transparent),transparent 70%);pointer-events:none}' +
    '.lc *{box-sizing:border-box}.lc-k{position:relative;font:600 11px/1 "Fira Code",ui-monospace,monospace;letter-spacing:.3em;text-transform:uppercase;color:var(--lc-a);margin:0 0 6px}' +
    '.lc-t{position:relative;margin:0;font:800 clamp(1.1rem,3vw,1.6rem)/1.15 Sora,Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#fff}' +
    '.lc-g{position:relative;display:flex;justify-content:center;gap:clamp(8px,2.4vw,18px);margin:14px 0 10px;flex-wrap:nowrap}' +
    '.lc-c{min-width:0;flex:1 1 0;max-width:120px;padding:12px 4px 9px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.04)}' +
    '.lc-n{display:block;font:700 clamp(1.5rem,6.4vw,2.8rem)/1 "Fira Code",ui-monospace,monospace;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 0 22px color-mix(in srgb,var(--lc-a) 55%,transparent)}' +
    '.lc-l{display:block;margin-top:6px;font:600 clamp(8.5px,1.9vw,10.5px)/1 Inter,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:rgba(232,243,240,.72)}' +
    '.lc-f{position:relative;margin:0;font-size:12px;line-height:1.5;color:rgba(232,243,240,.78)}.lc-f b{color:#fff}' +
    '.lc-done .lc-g{display:none}' +
    '.lc-bar{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:10px 16px;max-width:760px}.lc-bar .lc-g{margin:0;gap:6px}.lc-bar .lc-c{padding:6px 8px;max-width:64px}.lc-bar .lc-n{font-size:clamp(1.05rem,4.2vw,1.5rem)}.lc-bar .lc-l{font-size:8px;margin-top:3px}.lc-bar .lc-k{margin:0}.lc-bar .lc-t{font-size:.95rem}.lc-bar .lc-f{display:none}' +
    '@media(max-width:420px){.lc{padding:14px 10px 12px}.lc-c{padding:9px 2px 7px}}';
  function style() { if (d.getElementById('lcStyle')) return; var s = d.createElement('style'); s.id = 'lcStyle'; s.textContent = CSS; (d.head || d.documentElement).appendChild(s); }
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function parts(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; }
  function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
  function build(host) {
    if (host.getAttribute('data-lc-ready')) return; host.setAttribute('data-lc-ready', '1'); style();
    var brand = host.getAttribute('data-brand') || '', accent = host.getAttribute('data-accent');
    host.classList.add('lc'); if (host.getAttribute('data-variant') === 'bar') host.classList.add('lc-bar'); if (accent && /^#[0-9a-f]{6}$/i.test(accent)) host.style.setProperty('--lc-a', accent);
    host.setAttribute('role', 'timer'); host.setAttribute('aria-label', (brand ? brand + ' ' : '') + 'resmî açılış geri sayımı');
    var k = el('p', 'lc-k', 'Resmî açılış tarihi'), t = el('p', 'lc-t'), tm = el('time'); tm.setAttribute('datetime', '2027-01-01T00:00:00+03:00'); tm.textContent = '1 Ocak 2027'; t.appendChild(tm);
    var g = el('div', 'lc-g'), cells = {};
    [['d', 'Gün'], ['h', 'Saat'], ['m', 'Dakika'], ['s', 'Saniye']].forEach(function (u) { var c = el('div', 'lc-c'), n = el('span', 'lc-n', '00'), l = el('span', 'lc-l', u[1]); n.setAttribute('aria-hidden', 'true'); c.append(n, l); g.appendChild(c); cells[u[0]] = n; });
    var f = el('p', 'lc-f'); f.append('Kuruluş: ', el('b', null, FOUNDED), ' · Resmî açılış: ', el('b', null, '1 Ocak 2027'));
    var head = el('div', 'lc-h'); head.style.position = 'relative'; head.append(k, t); host.append(head, g, f);
    var lastMin = -1;
    function tick() {
      var ms = TARGET - Date.now();
      if (ms <= 0) { host.classList.add('lc-done'); k.textContent = 'Resmî açılış gerçekleşti'; tm.textContent = (brand ? brand + ' resmen açıldı' : 'Resmen açıldık'); host.removeAttribute('aria-label'); return false; }
      var p = parts(ms); cells.d.textContent = pad(p.d, p.d > 99 ? 3 : 2); cells.h.textContent = pad(p.h, 2); cells.m.textContent = pad(p.m, 2); cells.s.textContent = pad(p.s, 2);
      var mn = Math.floor(ms / 60000); if (mn !== lastMin) { lastMin = mn; host.setAttribute('aria-label', (brand ? brand + ' ' : '') + 'resmî açılışa ' + p.d + ' gün ' + p.h + ' saat ' + p.m + ' dakika kaldı'); }
      return true;
    }
    if (tick()) { var iv = w.setInterval(function () { if (!d.body.contains(host)) { w.clearInterval(iv); return; } if (!tick()) w.clearInterval(iv); }, 1000); }
  }
  function scan() { d.querySelectorAll('[data-launch-countdown]').forEach(build); }
  function auto() {
    var list = w.LAUNCH_AUTO; if (!Array.isArray(list)) return;
    list.forEach(function (a) {
      var t = d.querySelector(a.sel); if (!t || t.querySelector('[data-launch-countdown]') || d.querySelector('[data-launch-countdown][data-auto="' + a.sel.replace(/"/g, '') + '"]')) return;
      var h = d.createElement('div'); h.setAttribute('data-launch-countdown', ''); h.setAttribute('data-auto', a.sel); if (a.brand) h.setAttribute('data-brand', a.brand); if (a.accent) h.setAttribute('data-accent', a.accent); if (a.variant) h.setAttribute('data-variant', a.variant);
      if (a.where === 'before') t.parentNode.insertBefore(h, t); else if (a.where === 'after') t.parentNode.insertBefore(h, t.nextSibling); else t.appendChild(h); build(h);
    });
  }
  function boot() { scan(); auto(); try { var tm; new MutationObserver(function () { w.clearTimeout(tm); tm = w.setTimeout(function () { scan(); auto(); }, 150); }).observe(d.body, { childList: true, subtree: true }); } catch (_) {} }
  w.AethrionLaunch = { target: TARGET, mount: build, scan: scan };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
