/* AETHRION: Duyurular + çoklu anket + okunmamış rozeti + rütbeye göre kısayollar (ana ekran) ve «Duyurular ve Anketler» paneli. */
(function (w) {
  'use strict';
  if (w.__aethrionHomeNews) return; w.__aethrionHomeNews = true;
  var d = w.document, busy = false, last = 0, P = null, cache = { ann: null, polls: null };
  var SEEN = 'aethrion_ann_seen', USE = 'aethrion_feature_use';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(n, p) { return w.Parse && w.Parse.Cloud ? w.Parse.Cloud.run(n, p || {}) : Promise.reject(new Error('Sunucu hazır değil')); }
  function me() { try { return w.Parse.User.current(); } catch (e) { return null; } }
  function role() { var u = me(); try { return String((u && u.get('role')) || 'user').toLowerCase(); } catch (e) { return 'user'; } }
  function store(k, v) { try { if (v === undefined) return JSON.parse(w.localStorage.getItem(k) || 'null'); w.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } return null; }
  function when(x) { try { return new Date(x).toLocaleDateString('tr-TR'); } catch (e) { return ''; } }
  function seenMap() { return store(SEEN) || {}; }
  function uid() { var u = me(); return u ? u.id : 'anon'; }
  function unreadCount() { var s = seenMap()[uid()] || 0; return (Array.isArray(cache.ann) ? cache.ann : []).filter(function (a) { return new Date(a.createdAt).getTime() > s; }).length; }
  function paintBadge() {
    var n = unreadCount(); w.__aethrionAnnUnread = n;
    var b = d.getElementById('notificationBadge'); if (!b) return;
    var total = (Number(w.__aethrionNotifBase) || 0) + n; b.textContent = String(total); b.style.display = total ? '' : 'none';
    var h = d.getElementById('aewNewsBadge'); if (h) { h.textContent = n ? n + ' yeni' : ''; h.style.display = n ? '' : 'none'; }
  }
  function markSeen() { var m = seenMap(), t = 0; (Array.isArray(cache.ann) ? cache.ann : []).forEach(function (a) { t = Math.max(t, new Date(a.createdAt).getTime() || 0); }); m[uid()] = Math.max(t, Date.now() - 1000); store(SEEN, m); paintBadge(); }
  function css() {
    if (d.getElementById('aewNewsCss')) return;
    var s = d.createElement('style'); s.id = 'aewNewsCss';
    s.textContent = '#aewNews,.aewn{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;width:100%;margin:18px 0;text-align:left}.aewn .aewn-card{background:rgba(255,255,255,.06);border:1px solid rgba(148,198,189,.25);border-radius:14px;padding:16px;color:inherit}.aewn h3{margin:0 0 10px;font-size:16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.aewn .aewn-item{padding:9px 0;border-top:1px solid rgba(148,198,189,.18)}.aewn .aewn-item:first-of-type{border-top:0}.aewn .aewn-item b{display:block}.aewn .aewn-item small{opacity:.65}.aewn .aewn-item p{margin:4px 0 0;white-space:pre-wrap;word-break:break-word;opacity:.9}.aewn .aewn-new{background:#e5484d;color:#fff;border-radius:999px;font-size:11px;padding:2px 8px}.aewn button.aewn-vote,.aewn button.aewn-go{display:block;width:100%;margin:7px 0;padding:10px 12px;border-radius:10px;border:1px solid #339e90;background:#005b51;color:#fff;cursor:pointer;text-align:left;font:inherit}.aewn button:disabled{opacity:.6;cursor:default}.aewn .aewn-bar{position:relative;margin:7px 0;padding:9px 12px;border-radius:10px;background:rgba(98,162,151,.18);overflow:hidden}.aewn .aewn-bar i{position:absolute;inset:0 auto 0 0;background:rgba(0,153,137,.45)}.aewn .aewn-bar span{position:relative;display:flex;justify-content:space-between;gap:8px}.aewn .aewn-empty{opacity:.7;font-size:14px}.aewn .aewn-err{color:#e07a5f;font-size:13px}.aewn .aewn-poll{padding:10px 0;border-top:1px solid rgba(148,198,189,.18)}.aewn .aewn-poll:first-of-type{border-top:0}.aewn .aewn-quick{display:flex;flex-wrap:wrap;gap:8px}.aewn .aewn-quick button{width:auto;margin:0}';
    d.head.appendChild(s);
  }
  function annHtml(list, full) {
    var seen = seenMap()[uid()] || 0;
    var h = '<div class="aewn-card"><h3>📢 Duyurular <span id="aewNewsBadge" class="aewn-new" style="display:none"></span></h3>';
    if (!list || !list.length) h += '<div class="aewn-empty">Şu an duyuru yok.</div>';
    else list.slice(0, full ? 20 : 4).forEach(function (a) { var nw = new Date(a.createdAt).getTime() > seen; h += '<div class="aewn-item"><b>' + esc(a.title) + (nw ? ' <span class="aewn-new">YENİ</span>' : '') + '</b><small>' + esc(when(a.createdAt)) + '</small><p>' + esc(a.content) + '</p></div>'; });
    return h + '</div>';
  }
  function pollItem(p, loggedIn, ended) {
    var votes = p.votes || [], total = Number(p.total) || 0, h = '<div class="aewn-poll"><b>' + esc(p.question) + '</b>';
    (p.options || []).forEach(function (o, k) {
      var v = Number(votes[k]) || 0, pct = total ? Math.round(v * 100 / total) : 0;
      if (ended || p.voted || !loggedIn) h += '<div class="aewn-bar"><i style="width:' + pct + '%"></i><span><em>' + esc(o) + '</em><b>' + pct + '% · ' + v + '</b></span></div>';
      else h += '<button type="button" class="aewn-vote" data-p="' + esc(p.id) + '" data-i="' + k + '">' + esc(o) + '</button>';
    });
    h += '<small class="aewn-empty">' + (ended ? 'Sona erdi · ' + total + ' oy' : (p.voted ? 'Oyun kaydedildi · ' + total + ' oy' : (loggedIn ? 'Bir seçeneğe dokunarak oy ver.' : 'Oy vermek için giriş yap.'))) + (p.end_date && !ended ? ' · Bitiş: ' + esc(when(p.end_date)) : '') + '</small></div>';
    return h;
  }
  function pollHtml(r, full) {
    var loggedIn = !!me(), act = (r && r.active) || [], end = (r && r.ended) || [];
    var h = '<div class="aewn-card"><h3>🗳️ Oylama' + (act.length > 1 ? ' <small class="aewn-empty">' + act.length + ' aktif</small>' : '') + '</h3>';
    if (!act.length) h += '<div class="aewn-empty">Şu an aktif oylama yok.</div>'; else act.forEach(function (p) { h += pollItem(p, loggedIn, false); });
    if (full && end.length) { h += '<h3 style="margin-top:14px">Geçmiş anketler</h3>'; end.forEach(function (p) { h += pollItem(p, loggedIn, true); }); }
    return h + '</div>';
  }
  var DEFAULTS = { founder: ['Anket Yönetimi', 'Duyuru Yönetimi', 'Kullanıcı Yönetimi', 'Yönetici Özeti', 'Destek Gelen Kutusu'], admin: ['Duyuru Yönetimi', 'Kullanıcı Yönetimi', 'Yönetici Özeti', 'Destek Gelen Kutusu'], user: ['AETHRION AI', 'Duyurular ve Anketler', 'Güvenlik ve Oturumlar'] };
  function quickList() {
    var r = role(), base = DEFAULTS[r] || DEFAULTS.user, use = store(USE) || {}, top = Object.keys(use).sort(function (a, b) { return use[b] - use[a]; }).slice(0, 3);
    var out = []; (r === 'founder' || r === 'admin' ? base.concat(top) : top.concat(base)).forEach(function (x) { if (x && out.indexOf(x) === -1) out.push(x); });
    return out.slice(0, 6);
  }
  function quickHtml() {
    var r = role(), t = r === 'founder' ? 'Kurucu kısayolları' : (r === 'admin' ? 'Yönetici kısayolları' : 'Sana özel kısayollar');
    return '<div class="aewn-card" style="grid-column:1/-1"><h3>⚡ ' + t + '</h3><div class="aewn-quick">' + quickList().map(function (l) { return '<button type="button" class="aewn-go" data-f="' + esc(l) + '">' + esc(l) + '</button>'; }).join('') + '</div></div>';
  }
  function openFeature(l) { try { if (w.aethrionOpenFeature) return w.aethrionOpenFeature(l); if (P && P.openFeature) return P.openFeature(l); } catch (e) { } }
  function paint(b, full) {
    if (!b) return; css(); b.classList.add('aewn');
    b.innerHTML = (full ? '' : quickHtml()) + (cache.ann === null ? '<div class="aewn-card"><h3>📢 Duyurular</h3><div class="aewn-err">Duyurular şu an yüklenemedi.</div></div>' : annHtml(Array.isArray(cache.ann) ? cache.ann : [], full)) +
      (cache.polls === null ? '<div class="aewn-card"><h3>🗳️ Oylama</h3><div class="aewn-err">Oylama şu an yüklenemedi.</div></div>' : pollHtml(cache.polls, full));
    paintBadge();
  }
  function box() {
    var w0 = d.getElementById('aethrionExperienceWelcome'); if (!w0) return null;
    var n = d.getElementById('aewNews');
    if (!n) { n = d.createElement('section'); n.id = 'aewNews'; n.setAttribute('aria-label', 'Duyurular, oylama ve kısayollar'); var cat = w0.querySelector('#aewHomeCatalog'); if (cat) w0.insertBefore(n, cat); else w0.appendChild(n); }
    return n;
  }
  function fetchAll() {
    return Promise.all([run('getAnnouncements').catch(function () { return null; }),
      run('getPolls').catch(function () { return run('getActivePoll').then(function (p) { return { active: p ? [Object.assign({ total: (p.votes || []).reduce(function (a, v) { return a + (Number(v) || 0); }, 0) }, p)] : [], ended: [] }; }).catch(function () { return null; }); })]).then(function (r) { cache.ann = r[0]; cache.polls = r[1]; last = Date.now(); });
  }
  function load(force) {
    var n = box(); if (!n || busy || (!force && Date.now() - last < 15000)) return; busy = true;
    fetchAll().then(function () { paint(box(), false); }).then(function () { busy = false; }, function () { busy = false; });
  }
  d.addEventListener('click', function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var v = t.closest('button.aewn-vote');
    if (v) {
      v.disabled = true;
      run('votePoll', { pollId: v.getAttribute('data-p'), optionIndex: Number(v.getAttribute('data-i')) }).then(function () { return fetchAll(); }).then(function () { d.querySelectorAll('.aewn').forEach(function (b) { paint(b, b.getAttribute('data-full') === '1'); }); }, function (e) {
        var m = String((e && e.message) || e || 'Oy kaydedilemedi'); v.disabled = false;
        var x = d.createElement('div'); x.className = 'aewn-err'; x.textContent = m; v.parentNode.appendChild(x);
        if (/zaten oy/i.test(m)) fetchAll().then(function () { d.querySelectorAll('.aewn').forEach(function (b) { paint(b, b.getAttribute('data-full') === '1'); }); });
      });
      return;
    }
    var g = t.closest('button.aewn-go'); if (g) { openFeature(g.getAttribute('data-f')); return; }
    var f = t.closest('[data-aews-feature],[data-feature],[data-label]');
    if (f) { var l = f.getAttribute('data-aews-feature') || f.getAttribute('data-feature') || f.getAttribute('data-label'); if (l) { var u = store(USE) || {}; u[l] = (u[l] || 0) + 1; store(USE, u); } }
  }, true);
  function hook() {
    var Pa = w.Parse; if (!Pa || !Pa.Cloud || typeof Pa.Cloud.run !== 'function') return false;
    if (Pa.Cloud.run.__aen) return true; var o = Pa.Cloud.run;
    var f = function (name) { var r = o.apply(Pa.Cloud, arguments); if (/^(addAnnouncement|editAnnouncement|deleteAnnouncement|createPoll|editPoll|deletePoll)$/.test(String(name))) { Promise.resolve(r).then(function () { w.setTimeout(function () { last = 0; load(true); }, 400); }, function () { }); } return r; };
    f.__aen = true; Pa.Cloud.run = f; return true;
  }
  // Panel: Duyurular ve Anketler
  function build(label) {
    css(); var st = P.stage(); P.setHead(st, label, 'Duyurular, aktif ve geçmiş anketler', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    body.innerHTML = '<div class="aewn" data-full="1"><div class="aewn-card"><div class="aewn-empty">Yükleniyor…</div></div></div>';
    var b = body.querySelector('.aewn');
    fetchAll().then(function () { paint(b, true); markSeen(); });
    return true;
  }
  var t; new MutationObserver(function () { w.clearTimeout(t); t = w.setTimeout(function () { if (d.getElementById('aethrionExperienceWelcome') && !d.getElementById('aewNews')) load(true); }, 250); }).observe(d.documentElement, { childList: true, subtree: true });
  w.setInterval(function () { if (!d.hidden && me()) { if (d.getElementById('aewNews')) load(false); else fetchAll().then(paintBadge); } }, 60000);
  (function wait(n) { if (!hook() && n < 200) w.setTimeout(function () { wait(n + 1); }, 150); })(0);
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) P.builtin['Duyurular ve Anketler'] = build; else if (n < 60) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
  (function first(n) { if (me()) fetchAll().then(paintBadge); else if (n < 40) w.setTimeout(function () { first(n + 1); }, 1500); })(0);
})(window);
