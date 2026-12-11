/* AETHRION: giriş yapmadan görünen ana ekran duyuru + anket bölümleri.
   Herkes duyuruları ve tüm aktif anketlerin sonuçlarını görür; oy yalnızca girişli kullanıcıdadır. */
(function (w) {
  'use strict';
  if (w.__aethrionPublicNews) return; w.__aethrionPublicNews = true;
  var d = w.document, busy = false;
  function me() { try { return w.Parse.User.current(); } catch (e) { return null; } }
  function run(n, p) { return w.Parse && w.Parse.Cloud ? w.Parse.Cloud.run(n, p || {}) : Promise.reject(new Error('Sunucu hazır değil')); }
  function notify(m, t) { if (typeof w.showNotification === 'function') w.showNotification(m, t || 'info'); }
  function el(tag, css, text) { var e = d.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function sum(a) { return (a || []).reduce(function (x, v) { return x + (Number(v) || 0); }, 0); }
  function fetchPolls() {
    return run('getPolls').then(function (r) { return (r && r.active) || []; }).catch(function () {
      return run('getActivePoll').then(function (p) { return p ? [Object.assign({ total: sum(p.votes) }, p)] : []; });
    });
  }
  function login() { notify('Oy vermek için giriş yapın.', 'warning'); if (typeof w.openAuthModal === 'function') w.openAuthModal('login'); }
  function renderPolls(box, polls) {
    box.textContent = '';
    if (!polls.length) { box.appendChild(el('div', 'color:var(--text3);padding:8px', 'Şu an aktif anket yok.')); return; }
    var user = me();
    polls.forEach(function (p) {
      var card = el('div', 'margin-bottom:18px'); card.className = 'poll-question-card';
      var q = el('div', '', p.question || 'Anket'); q.className = 'poll-question'; card.appendChild(q);
      var total = Number(p.total) || sum(p.votes);
      (p.options || []).forEach(function (o, i) {
        var v = Number((p.votes || [])[i]) || 0, pct = total ? Math.round(v * 100 / total) : 0;
        var row = el('div', 'position:relative;margin:8px 0;padding:11px 14px;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:10px;overflow:hidden;display:flex;justify-content:space-between;gap:10px;text-align:left');
        row.className = 'poll-option';
        var bar = el('div', 'position:absolute;inset:0 auto 0 0;width:' + pct + '%;background:rgba(212,175,55,.16);pointer-events:none'); row.appendChild(bar);
        var lab = el('span', 'position:relative', o); var num = el('span', 'position:relative;opacity:.85', pct + '% · ' + v + ' oy');
        row.appendChild(lab); row.appendChild(num);
        if (user && !p.voted) {
          row.style.cursor = 'pointer'; row.setAttribute('role', 'button'); row.tabIndex = 0;
          var go = function () {
            if (row.getAttribute('data-busy')) return; row.setAttribute('data-busy', '1');
            run('votePoll', { pollId: p.id, optionIndex: i }).then(function () { notify('Oyunuz kaydedildi.', 'success'); return load(true); })
              .catch(function (e) { row.removeAttribute('data-busy'); notify((e && e.message) || 'Oy kaydedilemedi.', 'error'); if (/zaten oy/i.test(String(e && e.message))) load(true); });
          };
          row.addEventListener('click', go); row.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
        }
        card.appendChild(row);
      });
      var st = el('div', 'font-size:12px;color:var(--text3);margin-top:6px');
      st.textContent = total + ' oy' + (p.end_date ? ' · bitiş: ' + new Date(p.end_date).toLocaleDateString('tr-TR') : '') + (user ? (p.voted ? ' · oyunuz kaydedildi' : ' · bir seçeneğe dokunarak oy verin') : '');
      card.appendChild(st);
      if (!user) { var b = el('button', 'margin-top:8px;padding:9px 16px;border-radius:10px;border:1px solid var(--accent,#d4af37);background:transparent;color:var(--accent,#d4af37);font-weight:700;cursor:pointer', 'Oy vermek için giriş yap'); b.type = 'button'; b.className = 'btn-secondary'; b.addEventListener('click', login); card.appendChild(b); }
      box.appendChild(card);
    });
  }
  function renderAnn(box, list) {
    box.textContent = '';
    if (!list || !list.length) { box.appendChild(el('div', 'color:var(--text3);padding:8px', '📭 Henüz duyuru yok.')); return; }
    list.forEach(function (a) {
      var c = el('div', 'background:var(--surface,rgba(255,255,255,.05));border-radius:8px;padding:12px 16px;margin-bottom:8px;border-left:3px solid var(--accent,#d4af37);text-align:left');
      var h = el('div', 'display:flex;justify-content:space-between;gap:8px;align-items:center');
      h.appendChild(el('strong', '', a.title || 'Duyuru'));
      h.appendChild(el('span', 'font-size:10px;color:var(--text3)', a.createdAt ? new Date(a.createdAt).toLocaleString('tr-TR') : ''));
      c.appendChild(h); c.appendChild(el('div', 'font-size:13px;color:var(--text2);margin-top:4px;white-space:pre-wrap', a.content || '')); box.appendChild(c);
    });
  }
  function load(force) {
    var pollBox = d.getElementById('pollContainer'), annBox = d.getElementById('announcementList');
    if (!pollBox && !annBox) return Promise.resolve();
    if (busy && !force) return Promise.resolve(); busy = true;
    return Promise.all([
      annBox ? run('getAnnouncements').then(function (l) { renderAnn(annBox, l); }).catch(function () { annBox.textContent = ''; annBox.appendChild(el('div', 'color:var(--text3);padding:8px', 'Duyurular şu an yüklenemedi.')); }) : null,
      pollBox ? fetchPolls().then(function (l) { renderPolls(pollBox, l); }).catch(function () { pollBox.textContent = ''; pollBox.appendChild(el('div', 'color:var(--text3);padding:8px', 'Anketler şu an yüklenemedi.')); }) : null
    ]).then(function () { busy = false; }, function () { busy = false; });
  }
  w.aethrionPublicNewsReload = function () { return load(true); };
  // Eski (yalnız girişte çalışan, tek anketli) yükleyicilerin yerine geç.
  function take() { w.loadPoll = function () { return load(true); }; w.loadAnnouncements = function () { return load(true); }; }
  function start(n) {
    if (!(w.Parse && w.Parse.Cloud && typeof w.Parse.Cloud.run === 'function')) { if (n < 100) w.setTimeout(function () { start(n + 1); }, 200); return; }
    take(); load(true); w.setTimeout(take, 3000);
    w.setInterval(function () { if (!d.hidden) load(false); }, 60000);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { start(0); }); else start(0);
})(window);
