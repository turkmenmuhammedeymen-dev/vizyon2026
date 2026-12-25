/* AETHRION — Eski Takım sayfası (geri getirildi).
   Eski kodun tam ekran takım paneli: #teamPage overlay'i + eski mantık (aethrion-legacy.js).
   Yeni yönlendirmeler (/topluluk.html) yerine toggleTeamPage tekrar bu paneli açar. */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.__aeTeamPage) return; w.__aeTeamPage = true;

  var HTML =
    '<div class="team-page-header">' +
      '<h2>👥 <span data-i18n="Takım">Takım</span> <span id="teamPageBadge" style="background:var(--accent);color:var(--bg);border-radius:50%;padding:0 7px;font-size:12px;vertical-align:middle">0</span></h2>' +
      '<div class="team-page-actions">' +
        '<button type="button" class="btn-secondary btn-sm" id="teamPageAllBtn" data-act="all">🔎 Takımlar</button>' +
        '<button type="button" class="btn-secondary btn-sm" id="teamMemberManagementBtn" data-act="members" style="display:none">⚙️ Üyeler</button>' +
        '<button type="button" class="btn-secondary btn-sm" id="vizyonPatrolBtn" data-act="patrol" style="display:none">🛡️ Devriye</button>' +
        '<button type="button" class="btn-secondary btn-sm" id="vizyonSupportBtn" data-act="support" style="display:none">🆘 Destek</button>' +
        '<button type="button" class="btn-secondary btn-sm" data-act="jarvis">🤖 JARVIS</button>' +
        '<button type="button" class="team-page-close" id="teamPageXBtn" data-act="x" aria-label="Kapat">×</button>' +
      '</div>' +
    '</div>' +
    '<div class="team-page-body">' +
      '<div class="team-page-info" id="teamPageInfo"></div>' +
      '<div class="team-page-actions">' +
        '<button type="button" class="btn-primary btn-sm" id="teamPageCreateBtn" data-act="create">➕ Takım kur</button>' +
        '<input type="text" class="glow-input" id="teamPageCodeInput" placeholder="Takım kodu" maxlength="32" autocomplete="off">' +
        '<button type="button" class="btn-secondary btn-sm" id="teamPageJoinBtn" data-act="join">Kodla katıl</button>' +
        '<input type="email" class="glow-input" id="teamPageInviteInput" placeholder="Davet için e-posta" style="display:none" autocomplete="off">' +
        '<button type="button" class="btn-secondary btn-sm" id="teamPageInviteBtn" data-act="invite" style="display:none">✉️ Davet et</button>' +
        '<button type="button" class="btn-secondary btn-sm" id="teamPageLeaveBtn" data-act="leave" style="display:none">Takımdan ayrıl</button>' +
        '<button type="button" class="btn-secondary btn-sm" id="teamPageCloseBtn" data-act="closeteam" style="display:none">Takımı kapat</button>' +
        '<span id="teamPageMemberCount" style="color:var(--text3);font-size:13px">0 üye</span>' +
      '</div>' +
      '<div class="team-page-chat">' +
        '<div class="team-chat-messages" id="teamPageMessages"></div>' +
        '<div class="ai-input-area">' +
          '<input type="file" id="teamPageFileInput" style="display:none">' +
          '<button type="button" class="gif-btn" data-act="file" title="Dosya ekle" aria-label="Dosya ekle">📎</button>' +
          '<input type="text" class="glow-input" id="teamPageInput" placeholder="Takım mesajı yaz…" autocomplete="off">' +
          '<button type="button" class="btn-primary btn-sm" data-act="send">Gönder</button>' +
        '</div>' +
      '</div>' +
      '<div class="team-page-middle">' +
        '<div class="team-page-card"><h4>👤 Üyeler</h4><div id="teamPageMembersList"></div></div>' +
        '<div class="team-page-card"><h4>📝 Değişiklikler</h4><div id="teamPageChangesList"></div></div>' +
      '</div>' +
      '<div class="team-page-bottom">' +
        '<div class="team-page-card"><h4>📁 Projeler</h4><div id="teamPageProjects">Henüz proje yok.</div></div>' +
        '<div class="team-page-card"><h4>📬 Gelen kutusu</h4><div id="teamPageInbox">📭 Mesaj yok</div></div>' +
        '<div class="team-page-card"><h4>🧾 Kayıt</h4><div id="teamPageVizyonLog">Henüz kayıt yok.</div></div>' +
      '</div>' +
      '<div id="teamPageFounderPanel" style="display:none">' +
        '<h4>👑 Kurucu paneli</h4>' +
        '<div><input type="text" id="teamSearchInput" placeholder="Takım ara…" autocomplete="off">' +
        '<button type="button" class="btn-secondary btn-sm" data-act="search">Ara</button>' +
        '<button type="button" class="btn-secondary btn-sm" data-act="all">Tüm takımlar</button></div>' +
        '<div id="allTeamsList"></div>' +
      '</div>' +
    '</div>';

  function call(name) {
    var a = Array.prototype.slice.call(arguments, 1);
    try { if (typeof w[name] === 'function') return w[name].apply(w, a); } catch (e) { console.warn('[teampage]', name, e); }
    try { if (typeof w.showNotification === 'function') w.showNotification('Bu işlem şu an kullanılamıyor', 'warning'); } catch (e2) {}
  }
  var ACT = {
    x: function () { close(); }, create: function () { call('createTeamPage'); }, join: function () { call('joinTeamPageWithCode'); },
    invite: function () { call('inviteToTeamPage'); }, leave: function () { call('leaveTeamPage'); }, closeteam: function () { call('closeTeamPage'); },
    send: function () { call('sendTeamPageMessage'); }, members: function () { call('openTeamMemberManagement'); },
    all: function () { call('showAllTeams'); }, search: function () { call('searchTeams'); }, jarvis: function () { call('openJarvisFromTeamPage'); },
    patrol: function () { call('vizyonPatrol') ; }, support: function () { call('openVizyonSupport'); },
    file: function () { var f = d.getElementById('teamPageFileInput'); if (f) f.click(); }
  };

  var st = d.createElement('style'); st.id = 'aeTeamPageCss';
  st.textContent = '#teamPage[data-ae-team="1"]{padding-bottom:96px}#teamPage .team-page-card{min-width:0;margin:0 0 10px}';
  (d.head || d.documentElement).appendChild(st);
  function build() {
    var p = d.getElementById('teamPage');
    if (p && p.getAttribute('data-ae-team') === '1') return p;
    if (!p) { p = d.createElement('div'); p.id = 'teamPage'; (d.body || d.documentElement).appendChild(p); }
    p.className = 'team-page-overlay' + (p.classList.contains('open') ? ' open' : '');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Takım');
    p.innerHTML = HTML; p.setAttribute('data-ae-team', '1');
    p.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (b && ACT[b.getAttribute('data-act')]) ACT[b.getAttribute('data-act')]();
    });
    p.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      if (e.target.id === 'teamPageInput') { e.preventDefault(); ACT.send(); }
      else if (e.target.id === 'teamPageCodeInput') { e.preventDefault(); ACT.join(); }
      else if (e.target.id === 'teamPageInviteInput') { e.preventDefault(); ACT.invite(); }
      else if (e.target.id === 'teamSearchInput') { e.preventDefault(); ACT.search(); }
    });
    var fi = d.getElementById('teamPageFileInput');
    if (fi) fi.addEventListener('change', function () { if (fi.files && fi.files[0]) ACT.send(); });
    return p;
  }
  function open() {
    var p = build(); p.classList.add('open'); p.style.display = 'flex';
    try { d.body.style.overflow = 'hidden'; } catch (e) {}
    try { if (typeof w.loadTeamPage === 'function') { var r = w.loadTeamPage(); if (r && r.catch) r.catch(function (e) { console.warn('[teampage]', e); }); } } catch (e2) { console.warn('[teampage]', e2); }
  }
  function close() {
    var p = d.getElementById('teamPage'); if (!p) return;
    p.classList.remove('open'); p.style.display = 'none';
    try { d.body.style.overflow = ''; } catch (e) {}
  }
  function toggle() {
    var p = d.getElementById('teamPage');
    if (p && p.classList.contains('open')) close(); else open();
  }
  w.openTeamPage = open; w.closeTeamPageOverlay = close;
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var p = d.getElementById('teamPage'); if (p && p.classList.contains('open')) close(); } });

  function install() { w.toggleTeamPage = toggle; if (typeof w.closeModal !== 'function') w.closeModal = function (id) { var m = d.getElementById(id); if (m) { m.classList.remove('open'); m.style.display = 'none'; } }; }
  function init() { build(); install(); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
  install(); [400, 1500, 4000, 9000].forEach(function (t) { w.setTimeout(install, t); }); w.addEventListener('load', install);
})();
