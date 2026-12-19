/* AETHRION Güvenlik: oturum/cihaz listesi, uzaktan çıkış ve iki adımlı doğrulama (TOTP) + giriş sonrası doğrulama kapısı. */
(function (w, d) {
  'use strict';
  if (w.__aethrionSecurity) return; w.__aethrionSecurity = true;
  var P = null, gateShown = false, lastUid = '', nextTry = 0;
  w.addEventListener('aethrion:logout', function () { gateShown = false; lastUid = ''; nextTry = 0; });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(n, p) { return w.Parse && w.Parse.Cloud ? w.Parse.Cloud.run(n, p || {}) : Promise.reject(new Error('Bağlantı hazır değil.')); }
  function me() { try { return w.Parse.User.current(); } catch (e) { return null; } }
  function css() {
    if (d.getElementById('aeSecCss')) return;
    var s = d.createElement('style'); s.id = 'aeSecCss';
    s.textContent = '.aesc{max-width:860px;margin:0 auto;color:#e2f5f1;font:500 14px/1.55 Inter,system-ui,sans-serif}.aesc .c{background:#021914;border:1px solid #88c7bc2b;border-radius:14px;padding:16px;margin-bottom:14px}.aesc h2{font-size:16px;margin:0 0 8px;color:#70e4d7}.aesc p{color:#94b8b1;margin:4px 0 10px}.aesc button{margin:6px 6px 0 0;padding:10px 14px;border-radius:10px;border:0;cursor:pointer;background:linear-gradient(135deg,#007f6e,#00a28e);color:#fff;font-weight:600}.aesc button.r{background:#a33d3f}.aesc button.s{background:#11312b}.aesc button:disabled{opacity:.5}.aesc input{width:100%;box-sizing:border-box;margin:6px 0;padding:10px;border-radius:10px;border:1px solid #88c7bc40;background:#001411;color:#fff;font:inherit;letter-spacing:2px}.aesc .row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid #88c7bc1a;flex-wrap:wrap}.aesc .tag{background:#156f4e;color:#fff;border-radius:999px;font-size:11px;padding:2px 8px}.aesc .msg{margin-top:8px;font-size:13px}.aesc .ok{color:#62e1b3}.aesc .er{color:#fa908e}.aesc code{background:#001411;padding:8px 10px;border-radius:8px;display:block;word-break:break-all;user-select:all}.aesc .codes{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}';
    d.head.appendChild(s);
  }
  function when(x) { try { return new Date(x).toLocaleString('tr-TR'); } catch (e) { return ''; } }
  function msg(root, t, ok) { var m = root.querySelector('.msg'); if (m) { m.className = 'msg ' + (ok ? 'ok' : 'er'); m.textContent = t; } }
  function build(label) {
    css(); var st = P.stage(); P.setHead(st, label, 'Oturumlar, cihazlar ve iki adımlı doğrulama', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    if (!me()) { body.innerHTML = '<div class="aesc"><div class="c"><b>Giriş yapmalısın.</b></div></div>'; return true; }
    body.innerHTML = '<div class="aesc"><div class="c" id="aescTotp">Yükleniyor…</div><div class="c" id="aescSess">Yükleniyor…</div></div>';
    var root = body.querySelector('.aesc');
    function paintTotp() {
      var el = root.querySelector('#aescTotp');
      return run('aethrionTotpStatus').then(function (s) {
        if (s.enabled) {
          el.innerHTML = '<h2>🔐 İki adımlı doğrulama <span class="tag">AÇIK</span></h2><p>Yeni bir cihazdan giriş yapınca doğrulama kodu istenir. Kalan yedek kod: <b>' + (Number(s.backupLeft) || 0) + '</b></p><input id="aescOff" inputmode="numeric" maxlength="12" placeholder="Kapatmak için kod" aria-label="Kapatmak için kod"><button class="r" data-a="off">Kapat</button><div class="msg"></div>';
        } else {
          el.innerHTML = '<h2>🔐 İki adımlı doğrulama</h2><p>Google Authenticator, Microsoft Authenticator veya benzeri bir uygulamayla hesabını ikinci bir kodla koru.</p><button data-a="setup">Kurulumu başlat</button><div id="aescSetup"></div><div class="msg"></div>';
        }
      }).catch(function (e) { el.innerHTML = '<h2>🔐 İki adımlı doğrulama</h2><p class="er">' + esc(e && e.message || 'Yüklenemedi') + '</p>'; });
    }
    function paintSess() {
      var el = root.querySelector('#aescSess');
      return run('aethrionSessionList').then(function (r) {
        var list = r.sessions || [];
        el.innerHTML = '<h2>💻 Giriş yapılan oturumlar</h2><p>Tanımadığın oturumu sonlandır. Bu cihaz «şu an» olarak işaretlidir.</p>' + list.map(function (s) {
          return '<div class="row"><div><b>' + esc(s.via) + '</b>' + (s.current ? ' <span class="tag">şu an</span>' : '') + '<br><small>' + esc(when(s.createdAt)) + (s.device ? ' · ' + esc(s.device) : '') + '</small></div>' + (s.current ? '' : '<button class="r" data-a="rev" data-id="' + esc(s.id) + '">Sonlandır</button>') + '</div>';
        }).join('') + (list.length > 1 ? '<button class="s" data-a="revall">Diğer tüm oturumları kapat</button>' : '') + '<div class="msg"></div>';
      }).catch(function (e) { el.innerHTML = '<h2>💻 Oturumlar</h2><p class="er">' + esc(e && e.message || 'Yüklenemedi') + '</p>'; });
    }
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('button[data-a]'); if (!b) return; var a = b.getAttribute('data-a'), card = b.closest('.c');
      b.disabled = true;
      var fin = function () { b.disabled = false; };
      if (a === 'setup') run('aethrionTotpSetup').then(function (r) {
        card.querySelector('#aescSetup').innerHTML = '<p>1) Uygulamada «Anahtar gir» seç ve bu anahtarı yaz:</p><code>' + esc(r.secret) + '</code><p>2) Uygulamanın gösterdiği 6 haneli kodu gir:</p><input id="aescOn" inputmode="numeric" maxlength="6" placeholder="123456" aria-label="Doğrulama kodu"><button data-a="enable">Etkinleştir</button>';
        fin();
      }).catch(function (e) { msg(card, e.message, false); fin(); });
      else if (a === 'enable') run('aethrionTotpEnable', { code: (card.querySelector('#aescOn') || {}).value }).then(function (r) {
        card.innerHTML = '<h2>✅ Etkinleştirildi</h2><p><b>Yedek kodlarını şimdi kaydet.</b> Bir daha gösterilmez; her biri tek kullanımlıktır.</p><div class="codes">' + r.backupCodes.map(function (c) { return '<code>' + esc(c) + '</code>'; }).join('') + '</div>';
      }).catch(function (e) { msg(card, e.message, false); fin(); });
      else if (a === 'off') run('aethrionTotpDisable', { code: (card.querySelector('#aescOff') || {}).value }).then(function () { paintTotp(); }).catch(function (e) { msg(card, e.message, false); fin(); });
      else if (a === 'rev') run('aethrionSessionRevoke', { id: b.getAttribute('data-id') }).then(paintSess).catch(function (e) { msg(card, e.message, false); fin(); });
      else if (a === 'revall') { if (!w.confirm('Bu cihaz dışındaki tüm oturumlar kapatılsın mı?')) { fin(); return; } run('aethrionSessionRevokeOthers').then(paintSess).catch(function (e) { msg(card, e.message, false); fin(); }); }
    });
    paintTotp(); paintSess();
    return true;
  }
  // Giriş/yenileme sonrası: 2FA açık hesapta bu oturum doğrulanmadıysa tam ekran kod kapısı.
  // Kapı sayfa açılır açılmaz (durum sorgusundan ÖNCE) opak bir perde olarak gelir; arkadaki ekran görünmez ve kaydırılamaz.
  function lockCss() {
    if (d.getElementById('aeTotpLockCss')) return;
    var s = d.createElement('style'); s.id = 'aeTotpLockCss';
    s.textContent = 'html.ae-totp-lock,html.ae-totp-lock body{overflow:hidden!important;height:100%!important;touch-action:none!important;overscroll-behavior:none!important}html.ae-totp-lock body>*:not(#aeTotpGate):not(script):not(style){visibility:hidden!important}#aeTotpGate{position:fixed;inset:0;z-index:2147483600;background:#011712;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif;color:#e2f5f1;overscroll-behavior:contain}#aeTotpGate h2{font:800 20px/1.25 Inter,system-ui,sans-serif!important;letter-spacing:0!important;text-transform:none!important;margin:0 0 8px!important;color:#e2f5f1!important}';
    (d.head || d.documentElement).appendChild(s);
  }
  function cover() {
    var o = d.getElementById('aeTotpGate'); if (o) return o;
    lockCss(); css();
    o = d.createElement('div'); o.id = 'aeTotpGate'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Güvenlik denetimi');
    o.innerHTML = '<div class="aesc" style="max-width:380px;width:100%"><div class="c"><h2>🔐 Güvenlik denetimi</h2><p>Oturumun doğrulanıyor…</p></div></div>';
    (d.body || d.documentElement).appendChild(o);
    d.documentElement.classList.add('ae-totp-lock');
    ['wheel', 'touchmove'].forEach(function (t) { o.addEventListener(t, function (e) { if (!e.target.closest || !e.target.closest('input,button')) e.preventDefault(); }, { passive: false }); });
    return o;
  }
  function uncover() {
    var o = d.getElementById('aeTotpGate'); if (o && o.parentNode) o.parentNode.removeChild(o);
    d.documentElement.classList.remove('ae-totp-lock'); gateShown = false;
  }
  function announce() {
    var u = me();
    try { w.dispatchEvent(new CustomEvent('aethrion:authenticated', { detail: { user: u, totp: true } })); } catch (e) {}
    try { w.dispatchEvent(new CustomEvent('emsyllis:auth-state', { detail: { app: 'aethrion', authenticated: !!u, user: u } })); } catch (e) {}
    try { w.dispatchEvent(new CustomEvent('aethrion:totp-verified')); } catch (e) {}
  }
  function gate() {
    var u = me(); if (!u || gateShown || Date.now() < nextTry || u.id === lastUid) return; lastUid = u.id;
    var o = cover();
    run('aethrionTotpStatus').then(function (s) {
      if (!s || !s.enabled || s.verified) { uncover(); return; }
      gateShown = true;
      o.innerHTML = '<div class="aesc" style="max-width:380px;width:100%"><div class="c"><h2>🔐 Doğrulama kodu</h2><p>Hesabında iki adımlı doğrulama açık. Uygulamandaki 6 haneli kodu veya bir yedek kodu gir.</p><input id="aeTotpIn" autocomplete="one-time-code" inputmode="numeric" maxlength="12" placeholder="Kod"><button id="aeTotpGo">Doğrula</button><button class="s" id="aeTotpOut">Çıkış yap</button><div class="msg"></div></div></div>';
      var go = o.querySelector('#aeTotpGo'), inp = o.querySelector('#aeTotpIn');
      function submit() { if (!inp.value) return; go.disabled = true; run('aethrionTotpVerify', { code: inp.value }).then(function () { uncover(); announce(); }, function (e) { msg(o, e.message || 'Kod hatalı', false); go.disabled = false; }); }
      go.onclick = submit; inp.onkeydown = function (e) { if (e.key === 'Enter') submit(); };
      o.querySelector('#aeTotpOut').onclick = function () { if (typeof w.aethrionSoftLogout === 'function') { w.aethrionSoftLogout().then(uncover, uncover); return; } var f = function () { w.location.reload(); }; try { w.Parse.User.logOut().then(f, f); } catch (e) { f(); } };
      inp.focus();
    }).catch(function () { uncover(); lastUid = ''; nextTry = Date.now() + 60000; });
  }
  w.addEventListener('aethrion:authenticated', function () { if (!gateShown) { lastUid = ''; gate(); } });
  w.addEventListener('aethrion:logout', uncover);
  (function early(n) { if (me()) { gate(); return; } if (n < 40) w.setTimeout(function () { early(n + 1); }, 100); })(0);
  w.setInterval(function () { if (!me()) { lastUid = ''; return; } gate(); }, 3000);
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) P.builtin['Güvenlik ve Oturumlar'] = build; else if (n < 60) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
})(window, document);
