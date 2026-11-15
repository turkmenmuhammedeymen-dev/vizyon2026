/* AETHRION — eski sürümden geri getirilen özellikler: Ebeveyn Kontrolü paneli, asistan ayarları,
   bildirim düğmeleri, projeyi mağazada yayınlama, 3D sihirbazı ve karşılama kısayolları. */
(function (w, d) {
  'use strict';
  if (w.__aethrionRestore) return; w.__aethrionRestore = true;
  var P = null, st = { pin: '', unlocked: false, s: null, child: null };
  var FEATS = [['chat', '💬 Sohbet / AI'], ['store', '🛒 Mağaza'], ['game', '🎮 Oyun'], ['academy', '🎓 Akademi'], ['project', '🧩 Proje'], ['contest', '🏆 Yarışma'], ['dm', '✉️ Mesajlaşma']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function note(m, t) { try { if (w.showNotification) w.showNotification(m, t || 'info'); else if (P && P.note) P.note(m, t); } catch (e) { } }
  function run(fn, p) { if (!w.Parse || !w.Parse.Cloud) return Promise.reject(new Error('Bağlantı hazır değil.')); return w.Parse.Cloud.run(fn, p || {}); }
  function user() { try { return w.Parse && w.Parse.User.current && w.Parse.User.current(); } catch (e) { return null; } }
  function fmt(x) { try { return x ? new Date(x).toLocaleString('tr-TR') : '-'; } catch (e) { return '-'; } }

  /* ---------- Ebeveyn Kontrolü ---------- */
  function css() {
    if (d.getElementById('aeParCss')) return; var s = d.createElement('style'); s.id = 'aeParCss';
    s.textContent = '.aepar{max-width:900px;margin:0 auto;color:#e8f1ff;font:500 14px/1.55 Inter,system-ui,sans-serif}.aepar h2{font-size:16px;margin:0 0 8px;color:#75ddff}.aepar p{color:#9fb1ca;margin:4px 0}' +
      '.aepar .c{background:#0b1424;border:1px solid #9bbce32b;border-radius:14px;padding:16px;margin-bottom:14px}.aepar .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}' +
      '.aepar button{margin:6px 6px 0 0;padding:9px 14px;border-radius:10px;border:0;cursor:pointer;background:linear-gradient(135deg,#2c64d8,#3d86ff);color:#fff;font:800 13px Inter,system-ui,sans-serif}.aepar button.s{background:#1b2a45}.aepar button.r{background:#a8344a}.aepar button.on{outline:2px solid #75ddff}' +
      '.aepar input,.aepar select{box-sizing:border-box;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff;font:inherit;margin:4px 6px 0 0;max-width:100%}.aepar .row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #9bbce31a}' +
      '.aepar .pill{padding:2px 9px;border-radius:99px;font:800 11px sans-serif;background:#17c48a22;color:#5be3a8}.aepar .pill.off{background:#a8344a33;color:#ff8a9b}.aepar .w{border-color:#e2be5b66;background:#2a2410}';
    d.head.appendChild(s);
  }
  function openPanel() {
    if (!user()) { note('Önce giriş yap.', 'warning'); return false; }
    if (P && P.openFeature) { try { P.openFeature('Ebeveyn Kontrolü'); return true; } catch (e) { } }
    return build('Ebeveyn Kontrolü');
  }
  function build(label) {
    css(); var stage = P.stage(); P.setHead(stage, label, 'Güvenli mod, limitler, PIN ve çocuk hesabı denetimi', '');
    var body = P.$('.aep-body', stage); body.className = 'aep-body'; stage.classList.add('on'); body.innerHTML = '<div class="aepar"><p>Yükleniyor…</p></div>';
    st.pin = ''; st.unlocked = false; st.child = null; var root = body.querySelector('.aepar');
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) act(root, b.getAttribute('data-a'), b); });
    load(root); return true;
  }
  function load(root) {
    run('getParentSettings').then(function (s) { st.s = s; st.unlocked = !s.has_pin || st.unlocked; draw(root); }).catch(function (e) { root.innerHTML = '<div class="c w"><p>' + esc(e.message) + '</p></div>'; });
  }
  function toggleRow(label, on, a, k) { return '<div class="row"><span>' + label + '</span><span><span class="pill' + (on ? '' : ' off') + '">' + (on ? 'Açık' : 'Kapalı') + '</span><button class="s" data-a="' + a + '" data-k="' + k + '">' + (on ? 'Kapat' : 'Aç') + '</button></span></div>'; }
  function limitsHtml(s, who) {
    return '<div class="row"><span>Günlük limit (₺)</span><span><input id="aeLimD' + who + '" type="number" min="0" value="' + esc(s.daily_limit || 0) + '" style="width:110px"></span></div>' +
      '<div class="row"><span>Haftalık limit (₺)</span><span><input id="aeLimW' + who + '" type="number" min="0" value="' + esc(s.weekly_limit || 0) + '" style="width:110px"></span></div>' +
      '<div class="row"><span>Aylık limit (₺)</span><span><input id="aeLimM' + who + '" type="number" min="0" value="' + esc(s.monthly_limit || 0) + '" style="width:110px"></span></div>' +
      '<button data-a="savelim' + who + '">Limitleri kaydet</button>';
  }
  function featsHtml(f, who) { return FEATS.map(function (x) { return toggleRow(x[1], f[x[0]] !== false, 'feat' + who, x[0]); }).join(''); }
  function draw(root) {
    var s = st.s || {}, h = '<div class="c"><h2>🛡️ Ebeveyn Kontrolü</h2><p>Durum: <span class="pill' + (s.parent_mode ? '' : ' off') + '">' + (s.parent_mode ? 'Etkin' : 'Kapalı') + '</span>' + (s.parent_email ? ' · Ebeveyn: <b>' + esc(s.parent_email) + '</b>' : '') + (s.has_pin ? ' · PIN ayarlı' : '') + '</p></div>';
    if (!s.parent_mode) {
      h += '<div class="c"><h2>1 · Ebeveyn e-postası</h2><p>Ebeveynin e-postasına 6 haneli bir doğrulama kodu gönderilir.</p><input id="aeParEmail" type="email" placeholder="ebeveyn@ornek.com"><button data-a="reqcode">Kod gönder</button>' +
        '<h2 style="margin-top:14px">2 · Kodu gir</h2><input id="aeParCode" inputmode="numeric" maxlength="6" placeholder="6 haneli kod"><button data-a="verify">Doğrula ve etkinleştir</button></div>';
    } else if (s.has_pin && !st.unlocked) {
      h += '<div class="c"><h2>🔒 Ebeveyn PIN\'i</h2><input id="aeParPin" type="password" inputmode="numeric" maxlength="4" placeholder="4 haneli PIN"><button data-a="unlock">Aç</button><button class="s" data-a="resetreq">PIN\'imi unuttum</button><div id="aeParReset"></div></div>';
    } else {
      var f = s.features || {};
      h += '<div class="c"><h2>Bu hesap</h2>' + toggleRow('📍 Canlı takip', s.live_tracking, 'live', '') + limitsHtml(s, 'Self') + '<h3 style="margin:14px 0 4px;font-size:14px">İzin verilen özellikler</h3>' + featsHtml(f, 'Self') +
        '<div class="row"><span>⛔ Hesap askısı' + (s.is_suspended ? ' (' + esc(fmt(s.suspend_until)) + ')' : '') + '</span><span>' + (s.is_suspended ? '<button class="s" data-a="unsuspendSelf">Askıyı kaldır</button>' : '<input id="aeSusH" type="number" min="1" max="720" value="2" style="width:70px"> saat <button class="r" data-a="suspendSelf">Askıya al</button>') + '</span></div></div>' +
        '<div class="c"><h2>PIN</h2>' + (s.has_pin ? '<input id="aeOldPin" type="password" inputmode="numeric" maxlength="4" placeholder="Mevcut PIN">' : '') + '<input id="aeNewPin" type="password" inputmode="numeric" maxlength="4" placeholder="Yeni 4 haneli PIN"><button data-a="setpin">' + (s.has_pin ? 'PIN\'i değiştir' : 'PIN belirle') + '</button></div>' +
        '<div class="c"><h2>Çocuk hesabını yönet</h2><p>Ebeveyn e-postası senin hesabın olan ve ebeveyn modunu açmış bir hesabı buradan yönetirsin.</p><input id="aeChildMail" type="email" placeholder="cocuk@ornek.com"><button data-a="loadchild">Getir</button><div id="aeChild"></div></div>' +
        '<div class="c"><h2>Rapor ve güvenlik</h2><button class="s" data-a="reportSelf">Haftalık raporu e-postaya gönder</button><button class="r" data-a="removeSelf">Ebeveyn denetimini kaldır</button></div>';
    }
    root.innerHTML = h;
  }
  function childHtml(c) {
    return '<div class="c" style="margin-top:12px"><h2>Çocuk hesabı</h2><p>Puan: ' + esc(c.points) + ' · Seviye: ' + esc(c.level) + ' · Son etkinlik: ' + esc(fmt(c.lastActive)) + '</p>' + toggleRow('📍 Canlı takip', c.live_tracking, 'liveChild', '') + limitsHtml(c, 'Child') +
      '<h3 style="margin:14px 0 4px;font-size:14px">İzin verilen özellikler</h3>' + featsHtml(c.features || {}, 'Child') +
      '<div class="row"><span>⛔ Askı' + (c.is_suspended ? ' (' + esc(fmt(c.suspend_until)) + ')' : '') + '</span><span>' + (c.is_suspended ? '<button class="s" data-a="unsuspendChild">Kaldır</button>' : '<input id="aeSusHC" type="number" min="1" max="720" value="2" style="width:70px"> saat <button class="r" data-a="suspendChild">Askıya al</button>') + '</span></div>' +
      '<button class="s" data-a="sessions">Etkinlik geçmişi</button><button class="s" data-a="reportChild">Rapor gönder</button><button class="r" data-a="removeChild">Denetimi kaldır</button><div id="aeSess"></div></div>';
  }
  function val(root, id) { var e = root.querySelector('#' + id); return e ? e.value.trim() : ''; }
  function act(root, a, btn) {
    var pin = st.pin, cm = st.child, k = btn.getAttribute('data-k') || '';
    function p(extra) { return Object.assign({ pin: pin }, extra || {}); }
    function pc(extra) { return Object.assign({ childEmail: cm }, extra || {}); }
    function done(r) { note((r && r.message) || 'Tamam', 'success'); load(root); }
    function fail(e) { note(e && e.message || 'İşlem başarısız', 'error'); }
    function reloadChild() { run('getFullParentSettings', pc()).then(function (c) { root.querySelector('#aeChild').innerHTML = childHtml(c); }).catch(fail); }
    function limits(who) { return { daily_limit: val(root, 'aeLimD' + who), weekly_limit: val(root, 'aeLimW' + who), monthly_limit: val(root, 'aeLimM' + who) }; }
    var cur = function () { return st.s || {}; };
    switch (a) {
      case 'reqcode': run('requestParentVerification', { email: val(root, 'aeParEmail') }).then(function () { note('Kod gönderildi. E-postayı kontrol et.', 'success'); }).catch(fail); break;
      case 'verify': run('verifyParentCode', { code: val(root, 'aeParCode') }).then(function () { note('Ebeveyn kontrolü etkinleştirildi. Şimdi bir PIN belirle.', 'success'); st.unlocked = true; load(root); }).catch(fail); break;
      case 'unlock': run('verifyParentPin', { pin: val(root, 'aeParPin') }).then(function () { st.pin = val(root, 'aeParPin'); st.unlocked = true; load(root); }).catch(fail); break;
      case 'setpin': var np = val(root, 'aeNewPin'); run('setParentPin', { pin: np, oldPin: val(root, 'aeOldPin') || pin }).then(function (r) { st.pin = np; done(r); }).catch(fail); break;
      case 'live': run('toggleLiveTracking', p()).then(function (r) { done({ message: 'Canlı takip ' + (r.enabled ? 'açıldı' : 'kapatıldı') }); }).catch(fail); break;
      case 'savelimSelf': run('updateParentSettings', p({ settings: limits('Self') })).then(done).catch(fail); break;
      case 'featSelf': run('toggleParentFeature', p({ feature: k, enabled: (cur().features || {})[k] === false })).then(done).catch(fail); break;
      case 'suspendSelf': if (w.confirm('Hesabın seçilen süre boyunca kapatılacak. Emin misin?')) run('suspendChildAccount', p({ durationHours: Number(val(root, 'aeSusH')) })).then(done).catch(fail); break;
      case 'unsuspendSelf': run('unsuspendChildAccount', p()).then(done).catch(fail); break;
      case 'reportSelf': run('sendParentReport', p()).then(done).catch(fail); break;
      case 'removeSelf': if (w.confirm('Ebeveyn denetimi tamamen kaldırılsın mı? Limitler, PIN ve kısıtlar silinir.')) run('removeParentControl', p()).then(function (r) { st.unlocked = false; done(r); }).catch(fail); break;
      case 'loadchild': st.child = cm = val(root, 'aeChildMail'); if (!cm) return note('Çocuğun e-postasını yaz.', 'warning'); reloadChild(); break;
      case 'liveChild': run('toggleLiveTracking', pc()).then(reloadChild).catch(fail); break;
      case 'savelimChild': run('updateParentSettings', pc({ settings: limits('Child') })).then(function (r) { note(r.message, 'success'); reloadChild(); }).catch(fail); break;
      case 'featChild': var on = btn.parentNode.querySelector('.pill.off') !== null; run('toggleParentFeature', pc({ feature: k, enabled: on })).then(reloadChild).catch(fail); break;
      case 'suspendChild': run('suspendChildAccount', pc({ durationHours: Number(val(root, 'aeSusHC')) })).then(function (r) { note(r.message, 'success'); reloadChild(); }).catch(fail); break;
      case 'unsuspendChild': run('unsuspendChildAccount', pc()).then(function (r) { note(r.message, 'success'); reloadChild(); }).catch(fail); break;
      case 'sessions': run('getChildSessions', pc()).then(function (r) { root.querySelector('#aeSess').innerHTML = (r.sessions || []).map(function (x) { return '<div class="row"><span>' + esc(x.device) + '</span><span>' + esc(fmt(x.time)) + '</span></div>'; }).join(''); }).catch(fail); break;
      case 'reportChild': run('sendParentReport', pc()).then(function (r) { note(r.message, 'success'); }).catch(fail); break;
      case 'removeChild': if (w.confirm('Bu çocuk hesabındaki ebeveyn denetimi kaldırılsın mı?')) run('removeParentControl', pc()).then(function (r) { note(r.message, 'success'); root.querySelector('#aeChild').innerHTML = ''; }).catch(fail); break;
      case 'resetreq': run('requestParentReset').then(function () { root.querySelector('#aeParReset').innerHTML = '<p>Kod ebeveyn e-postana gönderildi.</p><input id="aeRCode" inputmode="numeric" maxlength="6" placeholder="Kod"><input id="aeRPin" type="password" inputmode="numeric" maxlength="4" placeholder="Yeni PIN"><button data-a="resetconf">PIN\'i sıfırla</button>'; }).catch(fail); break;
      case 'resetconf': run('confirmParentReset', { code: val(root, 'aeRCode'), newPin: val(root, 'aeRPin') }).then(function (r) { note(r.message, 'success'); st.pin = val(root, 'aeRPin'); st.unlocked = true; load(root); }).catch(fail); break;
    }
  }

  /* ---------- Asistan ayarları ---------- */
  var TG = { assistantLiveTracking: 'liveTracking', assistantWeeklyReport: 'weeklyReport', assistantNotifications: 'notifications', assistantVoiceResponse: 'voiceResponse' };
  function saveAssistantSettings() {
    var p = {}; Object.keys(TG).forEach(function (id) { var e = d.getElementById(id); p[TG[id]] = !!(e && e.classList.contains('active')); });
    return run('saveAssistantSettings', p).then(function (r) { note((r && r.message) || 'Asistan ayarları kaydedildi!', 'success'); if (w.closeModal) w.closeModal('assistantSettingsModal'); }).catch(function (e) { note(e && e.message || 'Kaydedilemedi', 'error'); });
  }

  /* ---------- Bildirimler ---------- */
  function closeNotif() { var pn = d.getElementById('aethrionNotificationPanel'); if (pn) pn.style.display = 'none'; }
  function markAll() {
    return run('getNotifications').then(function (l) {
      var un = (l || []).filter(function (n) { return !n.is_read; }); if (!un.length) { note('Okunmamış bildirim yok.', 'info'); return; }
      return Promise.all(un.map(function (n) { return run('markNotificationRead', { notificationId: n.id }).catch(function () { }); })).then(function () { note('Tüm bildirimler okundu.', 'success'); var r = d.getElementById('aethrionNotificationRefresh'); if (r) r.click(); });
    }).catch(function (e) { note(e && e.message || 'Hata', 'error'); });
  }

  /* ---------- Projeyi mağazada yayınla ---------- */
  function publishProject(id) {
    if (!user()) return note('Önce giriş yap.', 'warning');
    var old = d.getElementById('aePubModal'); if (old) old.remove();
    var m = d.createElement('div'); m.id = 'aePubModal'; m.style.cssText = 'position:fixed;inset:0;z-index:2147483200;background:rgba(2,6,16,.7);display:flex;align-items:center;justify-content:center;padding:16px';
    m.innerHTML = '<div style="width:min(440px,96vw);background:#0b1424;color:#e8f1ff;border:1px solid #9bbce340;border-radius:16px;padding:18px;font:500 14px Inter,system-ui,sans-serif"><h3 style="margin:0 0 10px">🛒 Mağazada yayınla</h3>' +
      '<label>Fiyat (1–10000)<input id="aePubPrice" type="number" min="1" max="10000" value="50" style="width:100%;box-sizing:border-box;margin:4px 0 10px;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff"></label>' +
      '<label>Tür<select id="aePubType" style="width:100%;box-sizing:border-box;margin:4px 0 10px;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff"><option>Kod</option><option>3D</option><option>Görsel</option></select></label>' +
      '<label>Açıklama<textarea id="aePubDesc" rows="3" maxlength="500" style="width:100%;box-sizing:border-box;margin:4px 0 10px;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff"></textarea></label>' +
      '<label>Kapak görseli adresi (isteğe bağlı)<input id="aePubImg" type="url" placeholder="https://" style="width:100%;box-sizing:border-box;margin:4px 0 12px;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff"></label>' +
      '<button id="aePubGo" style="padding:10px 16px;border:0;border-radius:10px;background:#2c64d8;color:#fff;font-weight:800;cursor:pointer">Yayınla</button> <button id="aePubX" style="padding:10px 16px;border:0;border-radius:10px;background:#1b2a45;color:#fff;cursor:pointer">Vazgeç</button></div>';
    d.body.appendChild(m);
    m.querySelector('#aePubX').onclick = function () { m.remove(); };
    m.querySelector('#aePubGo').onclick = function () {
      var price = Number(m.querySelector('#aePubPrice').value), desc = m.querySelector('#aePubDesc').value.trim(), img = m.querySelector('#aePubImg').value.trim();
      if (!(price >= 1 && price <= 10000)) return note('Fiyat 1–10000 arasında olmalı.', 'warning'); if (!desc) return note('Açıklama gerekli.', 'warning');
      if (img && !/^https:\/\//i.test(img)) return note('Görsel adresi https ile başlamalı.', 'warning');
      run('publishProjectToStore', { projectId: id, price: price, description: desc, imageUrl: img || undefined, type: m.querySelector('#aePubType').value }).then(function () { note('Proje mağazada yayınlandı!', 'success'); m.remove(); }).catch(function (e) { note(e && e.message || 'Yayınlanamadı', 'error'); });
    };
  }

  function home() { if (typeof w.showWelcome === 'function') return w.showWelcome(); if (typeof w.goHome === 'function') return w.goHome(); try { w.scrollTo(0, 0); } catch (e) { } }
  function open3D() { if (typeof w.open3DBuilder === 'function') return w.open3DBuilder(); if (w.aethrionOpenFeature) return w.aethrionOpenFeature('3D Studio'); note('3D Studio yüklenemedi.', 'warning'); }


  /* ---------- Asistan: hatırlatıcılar, ayarlar, günlük özet (core.js'teki yönlendirme taslaklarının yerine) ---------- */
  var MS = 'width:min(460px,96vw);max-height:86vh;overflow:auto;background:#0b1424;color:#e8f1ff;border:1px solid #9bbce340;border-radius:16px;padding:18px;font:500 14px Inter,system-ui,sans-serif';
  var IS = 'width:100%;box-sizing:border-box;margin:4px 0 10px;padding:9px;border-radius:10px;border:1px solid #9bbce340;background:#06101f;color:#e8f1ff';
  var BS = 'padding:10px 16px;border:0;border-radius:10px;background:#2c64d8;color:#fff;font-weight:800;cursor:pointer;margin:4px 6px 0 0';
  function modal(id, html) {
    var o = d.getElementById(id); if (o) o.remove();
    var m = d.createElement('div'); m.id = id; m.style.cssText = 'position:fixed;inset:0;z-index:2147483200;background:rgba(2,6,16,.7);display:flex;align-items:center;justify-content:center;padding:16px';
    m.innerHTML = '<div style="' + MS + '">' + html + '</div>'; m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-x]')) m.remove(); }); d.body.appendChild(m); return m;
  }
  function reminders() {
    if (!user()) return note('Önce giriş yap.', 'warning');
    var today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    var m = modal('aeRemModal', '<h3 style="margin:0 0 10px">⏰ Akıllı Hatırlatıcı</h3><label>Ne için?<input id="aeRemT" maxlength="200" style="' + IS + '"></label><label>Tarih<input id="aeRemD" type="date" value="' + today + '" style="' + IS + '"></label><label>Saat (Türkiye saati)<input id="aeRemH" type="time" value="09:00" style="' + IS + '"></label>' +
      '<button id="aeRemGo" style="' + BS + '">Ekle</button><button data-x style="' + BS + 'background:#1b2a45">Kapat</button><h4 style="margin:14px 0 6px">Son hatırlatıcılar</h4><div id="aeRemL">Yükleniyor…</div>');
    function list() { run('getReminders').then(function (r) { var l = (r && r.reminders) || []; m.querySelector('#aeRemL').innerHTML = l.length ? l.slice(0, 15).map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #9bbce31a"><span>' + esc(x.title) + '</span><span style="color:#9fb1ca">' + esc(x.date) + ' ' + esc(x.time) + (x.is_sent ? ' ✓' : '') + '</span></div>'; }).join('') : '<p style="color:#9fb1ca">Henüz hatırlatıcı yok.</p>'; }).catch(function () { m.querySelector('#aeRemL').textContent = 'Liste alınamadı.'; }); }
    list();
    m.querySelector('#aeRemGo').onclick = function () {
      var t = m.querySelector('#aeRemT').value.trim(), dt = m.querySelector('#aeRemD').value, h = m.querySelector('#aeRemH').value;
      if (!t || !dt) return note('Başlık ve tarih gerekli.', 'warning');
      run('createReminder', { title: t, date: dt, time: h || '09:00' }).then(function (r) { if (r && r.success) { note('Hatırlatıcı eklendi. Zamanı gelince bildirim alacaksın.', 'success'); m.querySelector('#aeRemT').value = ''; list(); } else note((r && r.error) || 'Kaydedilemedi', 'warning'); }).catch(function (e) { note(e && e.message || 'Kaydedilemedi', 'error'); });
    };
  }
  function assistantSettings() {
    if (!user()) return note('Önce giriş yap.', 'warning');
    var rows = [['assistantLiveTracking', '🟢 Canlı takip'], ['assistantWeeklyReport', '📊 Haftalık analiz'], ['assistantNotifications', '🔔 Bildirimler'], ['assistantVoiceResponse', '🎤 Sesli yanıt']];
    var m = modal('assistantSettingsModal', '<h3 style="margin:0 0 10px">⚙️ Asistan Ayarları</h3>' + rows.map(function (r) { return '<label style="display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid #9bbce31a">' + r[1] + '<input type="checkbox" id="' + r[0] + '" checked></label>'; }).join('') + '<button id="aeAsSave" style="' + BS + '">💾 Kaydet</button><button data-x style="' + BS + 'background:#1b2a45">Kapat</button>');
    run('getAssistantSettings').then(function (s) { rows.forEach(function (r) { var e = m.querySelector('#' + r[0]); if (e) e.checked = s[TG[r[0]]] !== false; }); }).catch(function () { });
    m.querySelector('#aeAsSave').onclick = function () { var p = {}; rows.forEach(function (r) { p[TG[r[0]]] = !!m.querySelector('#' + r[0]).checked; }); run('saveAssistantSettings', p).then(function (r) { note((r && r.message) || 'Kaydedildi', 'success'); m.remove(); }).catch(function (e) { note(e && e.message || 'Kaydedilemedi', 'error'); }); };
  }
  function summary() {
    var u = user(); if (!u) return note('Önce giriş yap.', 'warning');
    var m = modal('aeSumModal', '<h3 style="margin:0 0 10px">📊 Bugünkü Özet</h3><div id="aeSumB">Hazırlanıyor…</div><button data-x style="' + BS + 'background:#1b2a45">Kapat</button>');
    var today = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
    Promise.all([run('getReminders').catch(function () { return { reminders: [] }; }), run('getNotifications').catch(function () { return []; }), run('getUserPoints').catch(function () { return {}; })]).then(function (a) {
      var rem = (a[0].reminders || []).filter(function (x) { return x.date === today; }), un = (a[1] || []).filter(function (n) { return !n.is_read; }), pt = a[2] || {}, nm = (u.get && (u.get('name') || u.get('username'))) || '';
      var h = new Date().getHours(), g = h < 6 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
      m.querySelector('#aeSumB').innerHTML = '<p><b>' + g + (nm ? ' ' + esc(nm) : '') + '!</b></p><p>⏰ Bugünkü hatırlatıcı: <b>' + rem.length + '</b>' + (rem.length ? '<br>' + rem.map(function (x) { return '• ' + esc(x.time) + ' ' + esc(x.title); }).join('<br>') : '') + '</p><p>🔔 Okunmamış bildirim: <b>' + un.length + '</b></p><p>⭐ Puan: <b>' + esc(pt.points || 0) + '</b> · Seviye: ' + esc(pt.level || '-') + '</p>';
    });
  }
  function force() { w.setAssistantReminder = reminders; w.openAssistantSettings = assistantSettings; w.refreshAssistantSummary = summary; w.saveAssistantSettings = saveAssistantSettings; w._saveAssistantSettings = saveAssistantSettings; }

  function def(n, f) { if (typeof w[n] !== 'function') w[n] = f; }
  def('saveAssistantSettings', saveAssistantSettings); def('_saveAssistantSettings', saveAssistantSettings);
  def('closeNotificationPanel', closeNotif); def('markAllNotificationsRead', markAll); def('publishProjectToStore', publishProject);
  def('wizardOpen3DBuilder', open3D); def('goWelcome', home); def('showAllCards', home); def('showDashboardCards', home); def('openDashboardCard', home);
  w.openParentSettings = openPanel; w.closeParentSettings = function () { try { var s = P && P.stage && P.stage(); if (s) s.classList.remove('on'); } catch (e) { } };
  w.createParentAccount = openPanel; w.loadParentSettings = openPanel;
  force(); w.addEventListener('load', function () { force(); w.setTimeout(force, 2500); });
  (function reg(n) {
    P = w.__aethrionPanels;
    if (P && P.builtin) {
      P.builtin['Ebeveyn Kontrolü'] = build;
    }
    if (n < 80) w.setTimeout(function () { reg(n + 1); }, 400);
  })(0);
})(window, document);
