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
      '.ep-fab{position:fixed;right:16px;bottom:16px;z-index:2147483000;border:0;border-radius:999px;padding:11px 18px;font:600 14px/1 system-ui,sans-serif;cursor:pointer;background:var(--ep-accent,#00976d);color:#fff;box-shadow:0 6px 24px rgba(5,13,12,.35)}',
      '.ep-nav{cursor:pointer}',
      '.ep-back{position:fixed;inset:0;z-index:2147483001;background:rgba(5,13,12,.62);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 16px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
      '.ep-back.ep-open{display:flex}',
      '.ep-box{width:min(1040px,100%);margin:auto;border-radius:20px;padding:24px;background:var(--ep-bg,#021812);color:var(--ep-fg,#e5f6ef);border:1px solid var(--ep-line,rgba(127,127,127,.28));box-shadow:0 30px 80px rgba(5,13,12,.5);font-family:system-ui,-apple-system,Segoe UI,sans-serif}',
      '.ep-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px}',
      '.ep-head h2{margin:0;font-size:24px}.ep-sub{margin:4px 0 18px;opacity:.75;font-size:14px}',
      '.ep-x{border:0;background:transparent;color:inherit;font-size:26px;line-height:1;cursor:pointer;opacity:.7}',
      '.ep-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}',
      '.ep-card{position:relative;border:1px solid var(--ep-line,rgba(127,127,127,.28));border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:10px;background:rgba(127,127,127,.07)}',
      '.ep-card.ep-feat{border-color:var(--ep-accent,#00976d);box-shadow:0 0 0 1px var(--ep-accent,#00976d) inset}',
      '.ep-card.ep-cur{outline:2px solid #33c36c}',
      '.ep-badge{position:absolute;top:-10px;right:14px;background:var(--ep-accent,#00976d);color:#fff;font-size:11px;font-weight:700;border-radius:999px;padding:4px 10px}',
      '.ep-name{font-size:18px;font-weight:700}.ep-price{font-size:26px;font-weight:800}.ep-price small{font-size:13px;font-weight:500;opacity:.7}',
      '.ep-list{margin:0;padding:0;list-style:none;display:grid;gap:7px;font-size:14px;flex:1}',
      '.ep-list li{padding-left:20px;position:relative}.ep-list li:before{content:"✓";position:absolute;left:0;color:var(--ep-accent,#00976d);font-weight:700}',
      '.ep-btn{border:0;border-radius:12px;padding:12px 14px;font:700 14px/1 system-ui,sans-serif;cursor:pointer;background:var(--ep-accent,#00976d);color:#fff}',
      '.ep-btn[disabled]{opacity:.55;cursor:default}.ep-btn.ep-ghost{background:transparent;color:inherit;border:1px solid var(--ep-line,rgba(127,127,127,.4))}',
      '.ep-msg{margin-top:14px;font-size:14px;min-height:20px}.ep-msg.ep-err{color:#f87171}.ep-msg.ep-ok{color:#33c36c}',
      '.ep-foot{margin-top:14px;font-size:12px;opacity:.65}',
      '.ep-inline{padding:48px 16px;display:flex;justify-content:center}.ep-inline-box{box-shadow:none;width:min(1100px,100%)}'
    ].join('');
    document.head.appendChild(s);
  }
  function theme(el) {
    el = el || root; try {
      var cs = getComputedStyle(document.body), bg = cs.backgroundColor, fg = cs.color;
      if (!bg || bg === 'rgba(5,13,12,0)' || bg === 'transparent') bg = getComputedStyle(document.documentElement).backgroundColor;
      if (bg && bg !== 'rgba(5,13,12,0)' && bg !== 'transparent') { el.style.setProperty('--ep-bg', bg); el.style.setProperty('--ep-fg', fg); }
      if (cfg.accent) el.style.setProperty('--ep-accent', cfg.accent);
    } catch (e) { /* varsayılan tema */ }
  }
  function load() {
    if (plans) return Promise.resolve(plans);
    return fetch(cfg.plansUrl || '/plans/plans.json', { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('plans'); return r.json(); }).then(function (j) { plans = j; return j; });
  }
  function say(text, kind) { var list = document.querySelectorAll('.ep-msg'); for (var i = 0; i < list.length; i++) { list[i].className = 'ep-msg' + (kind ? ' ep-' + kind : ''); list[i].style.whiteSpace = 'pre-wrap'; list[i].textContent = text || ''; } }
  function html(inline) {
    var u = user(), cur = normId(current(u)), logged = !!u;
    var out = '<div class="ep-box' + (inline ? ' ep-inline-box' : '') + '"' + (inline ? '' : ' role="dialog" aria-modal="true" aria-label="Paketler"') + '><div class="ep-head"><div><h2>Paketler</h2></div>' + (inline ? '' : '<button class="ep-x" data-ep-close aria-label="Kapat">×</button>') + '</div>' +
      '<p class="ep-sub">' + (logged ? 'Mevcut paketin: <b>' + esc(labelOf(cur)) + '</b>. Yükseltmek için bir paket seç.' : 'Bir paket seçmek için önce hesabına giriş yapmalısın.') + '</p><div class="ep-grid">';
    plans.plans.forEach(function (p) {
      var isCur = logged && normId(p.id) === cur, free = normId(p.id) === 'free';
      var label = !logged ? (free ? 'Ücretsiz başla' : 'Giriş yap ve seç') : (isCur ? 'Mevcut paketin' : (free ? 'Ücretsiz pakete dön' : 'Paketi yükselt'));
      var disabled = isCur || (logged && free);
      out += '<div class="ep-card' + (p.popular ? ' ep-feat' : '') + (isCur ? ' ep-cur' : '') + '">' + (p.popular ? '<span class="ep-badge">En popüler</span>' : '') +
        '<div class="ep-name">' + esc(p.label) + '</div><div class="ep-price">' + esc(p.price_label || (p.price === 0 ? 'Ücretsiz' : 'Fiyat yakında')) + '</div>' +
        '<ul class="ep-list">' + (p.highlights || p.features || []).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
        '<button class="ep-btn' + (disabled ? ' ep-ghost' : '') + '" data-ep-plan="' + esc(p.id) + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button></div>';
    });
    return out + '</div><div class="ep-msg" role="status" aria-live="polite"></div><div class="ep-foot">Ödeme güvenli şekilde alınır; kart bilgilerin bu sitede saklanmaz. Paket sınırları sunucuda uygulanır.</div></div>';
  }
  function adminPanel() {
    if (!cfg.orders || !user()) return;
    Promise.resolve(cfg.orders.list()).then(function (res) {
      var rows = (res && res.orders) || []; var holders = document.querySelectorAll('.ep-box');
      for (var i = 0; i < holders.length; i++) {
        var old = holders[i].querySelector('.ep-admin'); if (old) old.remove();
        var d = document.createElement('div'); d.className = 'ep-admin'; d.style.cssText = 'margin-top:18px;border-top:1px solid rgba(127,127,127,.3);padding-top:12px;font-size:14px';
        d.innerHTML = '<b>Bekleyen siparişler (yönetici)</b>' + (rows.length ? rows.map(function (o) { return '<div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap"><span><b>' + esc(o.ref) + '</b> · ' + esc(o.plan) + (o.amount_try ? ' · ₺' + esc(o.amount_try) : '') + ' · ' + esc(o.email || o.user_id) + '</span><button class="ep-btn" style="padding:7px 10px" data-ep-approve="' + esc(o.id) + '">Onayla</button><button class="ep-btn ep-ghost" style="padding:7px 10px" data-ep-reject="' + esc(o.id) + '">Reddet</button></div>'; }).join('') : '<div style="opacity:.7;margin-top:6px">Bekleyen sipariş yok.</div>');
        holders[i].appendChild(d);
      }
    }).catch(function () { /* yönetici değil: panel gösterilmez */ });
  }
  var STAT = { pending: 'Ödeme bekleniyor', approved: 'Onaylandı', rejected: 'Reddedildi', expired: 'Süresi doldu' };
  function fmtDate(s) { try { var d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('tr-TR'); } catch (e) { return ''; } }
  function myPanel() {
    if (!cfg.orders || !user() || !(cfg.orders.mine || cfg.orders.status)) return;
    Promise.all([
      cfg.orders.mine ? Promise.resolve(cfg.orders.mine()).catch(function () { return null; }) : null,
      cfg.orders.status ? Promise.resolve(cfg.orders.status()).catch(function () { return null; }) : null
    ]).then(function (r) {
      var rows = ((r[0] && r[0].orders) || []).slice(0, 5), st = r[1] || {}; var holders = document.querySelectorAll('.ep-box');
      var plan = normId(String(st.plan || ''));
      var head = '';
      if (plan && plan !== 'free' && plan !== 'member') {
        var sub = st.subscription || {}, until = sub.period_end ? fmtDate(sub.period_end) : '';
        head = '<div style="margin:8px 0">Mevcut paketin: <b>' + esc(labelOf(plan)) + '</b>' + (until ? ' · ' + (sub.manual ? 'bitiş: ' : 'yenileme/bitiş: ') + esc(until) : '') +
          (st.subscription && !sub.manual && cfg.orders.portal ? ' <button class="ep-btn" style="padding:7px 10px" data-ep-portal="1">Aboneliği yönet</button>' : '') + '</div>';
      }
      for (var i = 0; i < holders.length; i++) {
        var old = holders[i].querySelector('.ep-mine'); if (old) old.remove();
        if (!rows.length && !head) continue;
        var d = document.createElement('div'); d.className = 'ep-mine'; d.style.cssText = 'margin-top:18px;border-top:1px solid rgba(127,127,127,.3);padding-top:12px;font-size:14px';
        d.innerHTML = '<b>Paketim ve siparişlerim</b>' + head + rows.map(function (o) { return '<div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap"><span><b>' + esc(o.ref) + '</b> · ' + esc(labelOf(normId(o.plan))) + (o.amount_try ? ' · ₺' + esc(o.amount_try) : '') + ' · ' + esc(STAT[o.status] || o.status) + '</span>' + (o.status === 'pending' ? '<button class="ep-btn" style="padding:7px 10px" data-ep-plan="' + esc(normId(o.plan)) + '">Ödeme talimatını göster</button>' : '') + '</div>'; }).join('');
        holders[i].appendChild(d);
      }
    });
  }
  function openPortal() {
    if (!cfg.orders || !cfg.orders.portal) return; say('Abonelik sayfası açılıyor…', '');
    Promise.resolve(cfg.orders.portal()).then(function (r) { if (r && r.url) location.href = r.url; else say('Abonelik sayfası açılamadı.', 'err'); }).catch(function (e) { say((e && e.message) || 'Abonelik sayfası açılamadı.', 'err'); });
  }
  function adminAction(kind, id) {
    var fn = kind === 'approve' ? cfg.orders.approve : cfg.orders.reject; say('İşleniyor…', '');
    Promise.resolve(fn(id)).then(function () { say(kind === 'approve' ? 'Sipariş onaylandı, paket açıldı.' : 'Sipariş reddedildi.', 'ok'); adminPanel(); }).catch(function (e) { say((e && e.message) || 'İşlem başarısız.', 'err'); });
  }
  function render() {
    if (!plans) return;
    if (root) { root.innerHTML = html(false); theme(root); }
    var inl = document.getElementById('emsyllis-plans-section');
    if (inl) { inl.innerHTML = html(true); theme(inl); }
    adminPanel(); myPanel();
  }
  function labelOf(id) { var f = (plans && plans.plans || []).filter(function (p) { return normId(p.id) === id; })[0]; return f ? f.label : id; }
  function open() {
    if (!cfg) return; ensureRoot();
    return load().then(function () { render(); root.classList.add('ep-open'); var b = root.querySelector('[data-ep-close]'); if (b) b.focus(); })
      .catch(function () { root.innerHTML = '<div class="ep-box"><div class="ep-head"><h2>Paketler</h2><button class="ep-x" data-ep-close>×</button></div><p>Paket bilgisi şu an yüklenemedi. Biraz sonra tekrar dene.</p></div>'; root.classList.add('ep-open'); });
  }
  function close() { if (root) root.classList.remove('ep-open'); }
  function choose(planId) {
    var u = user();
    if (!u) { close(); try { cfg.login && cfg.login(); } catch (e) { /* giriş penceresi yok */ } return; }
    if (!document.getElementById('emsyllis-plans-section') && !(root && root.classList.contains('ep-open'))) { open().then(function () { choose(planId); }); return; }
    if (normId(planId) === 'free') { say('Ücretsiz pakete dönmek için mevcut aboneliğini hesap ayarlarından iptal etmelisin.', ''); return; }
    if (typeof cfg.checkout !== 'function') { say('Ödeme sistemi bu uygulamada henüz etkin değil. Etkinleştiğinde bu butondan satın alabileceksin.', 'err'); return; }
    if (busy) return; busy = true; say('Güvenli ödeme sayfası hazırlanıyor…', '');
    Promise.resolve(cfg.checkout(planId)).then(function (res) {
      if (res && res.order) { say('Siparişin alındı. Referans kodun: ' + res.order.ref + (res.order.amount_label ? '\nÖdenecek tutar: ' + res.order.amount_label : '') + '\n\n' + res.order.instructions, 'ok'); return; }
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
      if (t.closest && t.closest('[data-ep-portal]')) openPortal();
      var ap = t.closest && t.closest('[data-ep-approve]'); if (ap) adminAction('approve', ap.getAttribute('data-ep-approve'));
      var rj = t.closest && t.closest('[data-ep-reject]'); if (rj) adminAction('reject', rj.getAttribute('data-ep-reject'));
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
  function mountInline() {
    var s = cfg.section; if (!s || document.getElementById('emsyllis-plans-section')) return;
    var ref = document.querySelector(s.selector); if (!ref) return; injectStyle();
    var el = document.createElement('section'); el.id = 'emsyllis-plans-section'; el.className = 'ep-inline';
    if (s.where === 'before') ref.parentNode.insertBefore(el, ref); else if (s.where === 'append') ref.appendChild(el); else ref.parentNode.insertBefore(el, ref.nextSibling);
    el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ep-plan]'); if (b && !b.disabled) choose(b.getAttribute('data-ep-plan')); if (e.target.closest && e.target.closest('[data-ep-portal]')) openPortal(); var ap = e.target.closest && e.target.closest('[data-ep-approve]'); if (ap) adminAction('approve', ap.getAttribute('data-ep-approve')); var rj = e.target.closest && e.target.closest('[data-ep-reject]'); if (rj) adminAction('reject', rj.getAttribute('data-ep-reject')); });
    load().then(render).catch(function () { el.remove(); });
  }
  function init(c) {
    cfg = c || {}; if (global.EmsyllisPlansReady) return; global.EmsyllisPlansReady = true;
    document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-plans-open]'); if (t) { e.preventDefault(); open(); } });
    document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-plans-open]:not(button):not(a)')) { e.preventDefault(); open(); } });
    function boot() { injectStyle(); addNav(); mountInline(); if (cfg.floating !== false && !document.querySelector('[data-plans-open]')) { var f = document.createElement('button'); f.className = 'ep-fab'; f.setAttribute('data-plans-open', ''); f.textContent = 'Paketler'; if (cfg.accent) f.style.setProperty('--ep-accent', cfg.accent); document.body.appendChild(f); } }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
    global.addEventListener('emsyllis:auth-state', function () { render(); });
    setTimeout(function () { addNav(); mountInline(); }, 1500); setTimeout(function () { addNav(); mountInline(); }, 4000);
    if (/[?&#]paketler\b/.test(global.location.search + global.location.hash)) setTimeout(open, 600);
  }
  global.EmsyllisPlans = { init: init, open: open, close: close, choose: choose, _esc: esc, _normId: normId };
})(window);
