/* AETHRION ana ekran: Duyurular + aktif Oylama (tüm kullanıcılar görür, giriş yapan oy verir). */
(function (w) {
  'use strict';
  if (w.__aethrionHomeNews) return; w.__aethrionHomeNews = true;
  var d = w.document, busy = false, last = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(n, p) { return w.Parse && w.Parse.Cloud ? w.Parse.Cloud.run(n, p || {}) : Promise.reject(new Error('Sunucu hazır değil')); }
  function css() {
    if (d.getElementById('aewNewsCss')) return;
    var s = d.createElement('style'); s.id = 'aewNewsCss';
    s.textContent = '#aewNews{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;width:100%;margin:18px 0;text-align:left}#aewNews .aewn-card{background:rgba(255,255,255,.06);border:1px solid rgba(160,190,220,.25);border-radius:14px;padding:16px;color:inherit}#aewNews h3{margin:0 0 10px;font-size:16px}#aewNews .aewn-item{padding:9px 0;border-top:1px solid rgba(160,190,220,.18)}#aewNews .aewn-item:first-of-type{border-top:0}#aewNews .aewn-item b{display:block}#aewNews .aewn-item small{opacity:.65}#aewNews .aewn-item p{margin:4px 0 0;white-space:pre-wrap;word-break:break-word;opacity:.9}#aewNews button.aewn-vote{display:block;width:100%;margin:7px 0;padding:10px 12px;border-radius:10px;border:1px solid #5b8fc4;background:#1d4f86;color:#fff;cursor:pointer;text-align:left;font:inherit}#aewNews button.aewn-vote:disabled{opacity:.6;cursor:default}#aewNews .aewn-bar{position:relative;margin:7px 0;padding:9px 12px;border-radius:10px;background:rgba(120,150,190,.18);overflow:hidden}#aewNews .aewn-bar i{position:absolute;inset:0 auto 0 0;background:rgba(66,133,214,.45)}#aewNews .aewn-bar span{position:relative;display:flex;justify-content:space-between;gap:8px}#aewNews .aewn-empty{opacity:.7;font-size:14px}#aewNews .aewn-err{color:#e07a5f;font-size:13px}';
    d.head.appendChild(s);
  }
  function box() {
    var w0 = d.getElementById('aethrionExperienceWelcome'); if (!w0) return null;
    var n = d.getElementById('aewNews');
    if (!n) { n = d.createElement('section'); n.id = 'aewNews'; n.setAttribute('aria-label', 'Duyurular ve oylama'); var cat = w0.querySelector('#aewHomeCatalog'); if (cat) w0.insertBefore(n, cat); else w0.appendChild(n); }
    return n;
  }
  function when(x) { try { return new Date(x).toLocaleDateString('tr-TR'); } catch (e) { return ''; } }
  function annHtml(list) {
    var h = '<div class="aewn-card"><h3>📢 Duyurular</h3>';
    if (!list || !list.length) h += '<div class="aewn-empty">Şu an duyuru yok.</div>';
    else list.slice(0, 5).forEach(function (a) { h += '<div class="aewn-item"><b>' + esc(a.title) + '</b><small>' + esc(when(a.createdAt)) + '</small><p>' + esc(a.content) + '</p></div>'; });
    return h + '</div>';
  }
  function pollHtml(p) {
    var h = '<div class="aewn-card"><h3>🗳️ Oylama</h3>';
    if (!p) return h + '<div class="aewn-empty">Şu an aktif oylama yok.</div></div>';
    var votes = p.votes || [], total = 0, i; for (i = 0; i < (p.options || []).length; i++) total += Number(votes[i]) || 0;
    h += '<div><b>' + esc(p.question) + '</b></div>';
    var loggedIn = !!(w.Parse && w.Parse.User && w.Parse.User.current());
    (p.options || []).forEach(function (o, k) {
      var v = Number(votes[k]) || 0, pct = total ? Math.round(v * 100 / total) : 0;
      if (p.voted || !loggedIn) h += '<div class="aewn-bar"><i style="width:' + pct + '%"></i><span><em>' + esc(o) + '</em><b>' + pct + '% · ' + v + '</b></span></div>';
      else h += '<button type="button" class="aewn-vote" data-i="' + k + '">' + esc(o) + '</button>';
    });
    h += '<small class="aewn-empty">' + (p.voted ? 'Oyun kaydedildi. Toplam ' + total + ' oy.' : (loggedIn ? 'Bir seçeneğe dokunarak oy ver.' : 'Oy vermek için giriş yap.')) + '</small>';
    if (p.end_date) h += '<br><small class="aewn-empty">Bitiş: ' + esc(when(p.end_date)) + '</small>';
    return h + '</div>';
  }
  function load(force) {
    if (busy || (!force && Date.now() - last < 15000)) return; var n = box(); if (!n) return; busy = true; css();
    Promise.all([run('getAnnouncements').catch(function () { return null; }), run('getActivePoll').catch(function () { return undefined; })]).then(function (r) {
      last = Date.now(); var b = box(); if (!b) return;
      b.innerHTML = (r[0] === null ? '<div class="aewn-card"><h3>📢 Duyurular</h3><div class="aewn-err">Duyurular şu an yüklenemedi.</div></div>' : annHtml(r[0])) +
        (r[1] === undefined ? '<div class="aewn-card"><h3>🗳️ Oylama</h3><div class="aewn-err">Oylama şu an yüklenemedi.</div></div>' : pollHtml(r[1]));
    }).then(function () { busy = false; }, function () { busy = false; });
  }
  d.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest && ev.target.closest('#aewNews button.aewn-vote'); if (!b) return;
    b.disabled = true;
    run('votePoll', { optionIndex: Number(b.getAttribute('data-i')) }).then(function () { load(true); }, function (e) {
      var m = String((e && e.message) || e || 'Oy kaydedilemedi'); b.disabled = false;
      var n = d.getElementById('aewNews'); if (n) { var x = n.querySelector('.aewn-err') || d.createElement('div'); x.className = 'aewn-err'; x.textContent = m; b.parentNode.appendChild(x); }
      if (/zaten oy/i.test(m)) load(true);
    });
  });
  // Kurucu/yönetici bir duyuru ya da anket işlemi yaptığında ana ekran hemen yenilensin.
  function hook() {
    var P = w.Parse; if (!P || !P.Cloud || typeof P.Cloud.run !== 'function') return false;
    if (P.Cloud.run.__aen) return true; var o = P.Cloud.run;
    var f = function (name) { var r = o.apply(P.Cloud, arguments); if (/^(addAnnouncement|editAnnouncement|deleteAnnouncement|createPoll|editPoll|deletePoll)$/.test(String(name))) { Promise.resolve(r).then(function () { w.setTimeout(function () { load(true); }, 400); }, function () { }); } return r; };
    f.__aen = true; P.Cloud.run = f; return true;
  }
  var t; new MutationObserver(function () { w.clearTimeout(t); t = w.setTimeout(function () { if (d.getElementById('aethrionExperienceWelcome')) { if (!d.getElementById('aewNews')) load(true); } }, 250); }).observe(d.documentElement, { childList: true, subtree: true });
  w.setInterval(function () { if (!d.hidden && d.getElementById('aewNews')) load(false); }, 60000);
  (function wait(n) { if (!hook() && n < 200) w.setTimeout(function () { wait(n + 1); }, 150); })(0);
})(window);
