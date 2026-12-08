/* EMSYLLIS ortak "Paketler" bileşeni — AETHRION, TdevKuantum, SENTRIX için aynı dosya.
   Paket verisi: /plans/plans.json (her depoda kendi içeriği). Fiyat gerçeği ödeme sağlayıcısındadır;
   price_label yalnızca gösterimdir. Sınırlar sunucuda uygulanır; bu bileşen güvenlik sınırı DEĞİLDİR.
   Kullanım: EmsyllisPlans.init({ app, accent, getUser, login, currentPlan, checkout, nav:[{selector,where,label}], floating }) */
(function (global) {
  'use strict';
  var cfg = null, plans = null, root = null, busy = false;
  var STYLE_ID = 'ep-style';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() { try { return cfg.getUser ? cfg.getUser() : null; } catch (e) { return null; } }
  function current(u) { try { return String((cfg.currentPlan ? cfg.currentPlan(u) : (u && u.get && u.get('plan'))) || 'free').toLowerCase(); } catch (e) { return 'free'; } }
  function normId(p) { return p === 'member' || p === 'guest' || p === 'ucretsiz' ? 'free' : p; }
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style'); s.id = STYLE_ID;
    s.textContent = [
      '.ep-fab{position:fixed;right:16px;bottom:16px;z-index:2147483000;border:0;border-radius:999px;padding:11px 18px;font:600 14px/1 system-ui,sans-serif;cursor:pointer;background:var(--ep-accent,#7c5cff);color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35)}',
      '.ep-nav{cursor:pointer}',
      '.ep-back{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.62);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 16px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
      '.ep-back.ep-open{display:flex}',
      '.ep-box{width:min(1040px,100%);margin:auto;border-radius:20px;padding:24px;background:var(--ep-bg,#0f1222);color:var(--ep-fg,#eef0ff);border:1px solid var(--ep-line,rgba(127,127,127,.28));box-shadow:0 30px 80px rgba(0,0,0,.5);font-family:system-ui,-apple-system,Segoe UI,sans-serif}',
      '.ep-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px}',
      '.ep-head h2{margin:0;font-size:24px}.ep-sub{margin:4px 0 18px;opacity:.75;font-size:14px}',
      '.ep-x{border:0;background:transparent;color:inherit;font-size:26px;line-height:1;cursor:pointer;opacity:.7}',
      '.ep-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}',
      '.ep-card{position:relative;border:1px solid var(--ep-line,rgba(127,127,127,.28));border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:10px;background:rgba(127,127,127,.07)}',
      '.ep-card.ep-feat{border-color:var(--ep-accent,#7c5cff);box-shadow:0 0 0 1px var(--ep-accent,#7c5cff) inset}',
      '.ep-card.ep-cur{outline:2px solid #22c55e}',
      '.ep-badge{position:absolute;top:-10px;right:14px;background:var(--ep-accent,#7c5cff);color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:4px 10px}',
      '.ep-name{font-size:18px;font-weight:700}.ep-price{font-size:26px;font-weight:800}.ep-price small{font-size:13px;font-weight:500;opacity:.7}',
      '.ep-list{margin:0;padding:0;list-style:none;display:grid;gap:7px;font-size:14px;flex:1}',
      '.ep-list li{padding-left:20px;position:relative}.ep-list li:before{content:"✓";position:absolute;left:0;color:var(--ep-accent,#7c5cff);font-weight:700}',
      '.ep-btn{border:0;border-radius:12px;padding:12px 14px;font:700 14px/1 system-ui,sans-serif;cursor:pointer;background:var(--ep-accent,#7c5cff);color:#fff}',
      '.ep-btn[disabled]{opacity:.55;cursor:default}.ep-btn.ep-ghost{background:transparent;color:inherit;border:1px solid var(--ep-line,rgba(127,127,127,.4))}',
      '.ep-msg{margin-top:14px;font-size:14px;min-height:20px}.ep-msg.ep-err{color:#f87171}.ep-msg.ep-ok{color:#22c55e}',
      '.ep-foot{margin-top:14px;font-size:12px;opacity:.65}'
    ].join('');
    document.head.appendChild(s);
  }
  function theme() {
    try {
      var cs = getComputedStyle(document.body), bg = cs.backgroundColor, fg = cs.color;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = getComputedStyle(document.documentElement).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { root.style.setProperty('--ep-bg', bg); root.style.setProperty('--ep-fg', fg); }
      if (cfg.accent) root.style.setProperty('--ep-accent', cfg.accent);
    } catch (e) { /* varsayılan tema */ }
  }
  function load() {
    if (plans) return Promise.resolve(plans);
    return fetch(cfg.plansUrl || '/plans/plans.json', { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('plans'); return r.json(); }).then(function (j) { plans = j; return j; });
  }
  function say(text, kind) { var m = root && root.querySelector('.ep-msg'); if (m) { m.className = 'ep-msg' + (kind ? ' ep-' + kind : ''); m.textContent = text || ''; } }
  function render() {
    if (!plans) return;
    var u = user(), cur = normId(current(u)), logged = !!u;
    var html = '<div class="ep-box" role="dialog" aria-modal="true" aria-label="Paketler"><div class="ep-head"><div><h2>Paketler</h2></div><button class="ep-x" data-ep-close aria-label="Kapat">×</button></div>' +
      '<p class="ep-sub">' + (logged ? 'Mevcut paketin: <b>' + esc(labelOf(cur)) + '</b>. Yükseltmek için bir paket seç.' : 'Bir paket seçmek için önce hesabına giriş yapmalısın.') + '</p><div class="ep-grid">';
    plans.plans.forEach(function (p, i) {
      var isCur = logged && normId(p.id) === cur, free = normId(p.id) === 'free';
      var label = !logged ? (free ? 'Ücretsiz başla' : 'Giriş yap ve seç') : (isCur ? 'Mevcut paketin' : (free ? 'Ücretsiz pakete dön' : 'Paketi yükselt'));
      var disabled = isCur || (logged && free);
      html += '<div class="ep-card' + (p.popular ? ' ep-feat' : '') + (isCur ? ' ep-cur' : '') + '">' + (p.popular ? '<span class="ep-badge">En popüler</span>' : '') +
        '<div class="ep-name">' + esc(p.label) + '</div><div class="ep-price">' + esc(p.price_label || (p.price === 0 ? 'Ücretsiz' : 'Fiyat yakında')) + '</div>' +
        '<ul class="ep-list">' + (p.highlights || p.features || []).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
        '<button class="ep-btn' + (disabled ? ' ep-ghost' : '') + '" data-ep-plan="' + esc(p.id) + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button></div>';
    });
    html += '</div><div class="ep-msg" role="status" aria-live="polite"></div><div class="ep-foot">Ödeme, sağlayıcının güvenli sayfasında yapılır; kart bilgilerin bu sitede saklanmaz. Paket sınırları sunucuda uygulanır.</div></div>';
    root.innerHTML = html; theme();
  }
  function labelOf(id) { var f = (plans && plans.plans || []).filter(function (p) { return normId(p.id) === id; })[0]; return f ? f.label : id; }
  function open() {
    if (!cfg) return; ensureRoot();
    load().then(function () { render(); root.classList.add('ep-open'); var b = root.querySelector('[data-ep-close]'); if (b) b.focus(); })
      .catch(function () { root.innerHTML = '<div class="ep-box"><div class="ep-head"><h2>Paketler</h2><button class="ep-x" data-ep-close>×</button></div><p>Paket bilgisi şu an yüklenemedi. Biraz sonra tekrar dene.</p></div>'; root.classList.add('ep-open'); });
  }
  function close() { if (root) root.classList.remove('ep-open'); }
  function choose(planId) {
    var u = user();
    if (!u) { close(); try { cfg.login && cfg.login(); } catch (e) { /* giriş penceresi yok */ } return; }
    if (normId(planId) === 'free') { say('Ücretsiz pakete dönmek için mevcut aboneliğini hesap ayarlarından iptal etmelisin.', ''); return; }
    if (typeof cfg.checkout !== 'function') { say('Ödeme sistemi bu uygulamada henüz etkin değil. Etkinleştiğinde bu butondan satın alabileceksin.', 'err'); return; }
    if (busy) return; busy = true; say('Güvenli ödeme sayfası hazırlanıyor…', '');
    Promise.resolve(cfg.checkout(planId)).then(function (res) {
      var url = res && (res.url || res);
      if (typeof url === 'string' && /^https:\/\//.test(url)) { say('Ödeme sayfasına yönlendiriliyorsun…', 'ok'); global.location.href = url; }
      else say('Ödeme sayfası açılamadı. Lütfen tekrar dene.', 'err');
    }).catch(function (e) { say((e && e.message) || 'Ödeme başlatılamadı.', 'err'); }).then(function () { busy = false; });
  }
  function ensureRoot() {
    if (root) return; injectStyle();
    root = document.createElement('div'); root.className = 'ep-back'; root.id = 'emsyllisPlansRoot'; document.body.appendChild(root);
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (t === root || (t.closest && t.closest('[data-ep-close]'))) return close();
      var b = t.closest && t.closest('[data-ep-plan]'); if (b && !b.disabled) choose(b.getAttribute('data-ep-plan'));
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }
  function addNav() {
    (cfg.nav || []).forEach(function (n) {
      var host = document.querySelector(n.selector); if (!host || host.querySelector('[data-plans-open]')) return;
      var el = document.createElement(n.tag || 'a'); el.setAttribute('data-plans-open', ''); el.className = (n.className || '') + ' ep-nav'; el.textContent = n.label || 'Paketler'; if (el.tagName === 'A') el.setAttribute('href', '#paketler'); else el.setAttribute('type', 'button'); if (n.html) el.innerHTML = n.html;
      if (n.where === 'prepend') host.insertBefore(el, host.firstChild); else host.appendChild(el);
    });
  }
  function init(c) {
    cfg = c || {}; if (global.EmsyllisPlansReady) return; global.EmsyllisPlansReady = true;
    document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-plans-open]'); if (t) { e.preventDefault(); open(); } });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-plans-open]:not(button):not(a)')) { e.preventDefault(); open(); } });
    function boot() { injectStyle(); addNav(); if (cfg.floating !== false && !document.querySelector('[data-plans-open]')) { var f = document.createElement('button'); f.className = 'ep-fab'; f.setAttribute('data-plans-open', ''); f.textContent = 'Paketler'; if (cfg.accent) f.style.setProperty('--ep-accent', cfg.accent); document.body.appendChild(f); } }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
    global.addEventListener('emsyllis:auth-state', function () { if (root && root.classList.contains('ep-open')) render(); });
    setTimeout(addNav, 1500); setTimeout(addNav, 4000);
    if (/[?&#]paketler\b/.test(global.location.search + global.location.hash)) setTimeout(open, 600);
  }
  global.EmsyllisPlans = { init: init, open: open, close: close, choose: choose, _esc: esc, _normId: normId };
})(window);
