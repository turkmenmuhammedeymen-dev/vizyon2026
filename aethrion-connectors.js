/* AETHRION — JARVIS Eklentileri (bağlayıcılar)
   Kullanıcı isterse kendi hesaplarını/anahtarlarını bağlar; JARVIS bu eklentilerle okuma yapar, YAZMA eylemleri için her seferinde onay ister.
   Belirteçler yalnızca bu tarayıcıda (oturum boyunca; istenirse hatırlanır) tutulur, sunucuya sadece o isteğin içinde gider ve kaydedilmez. */
(function (w, d) {
  'use strict';
  if (w.AethrionConnectors) return;
  var GOOGLE_CLIENT = '648997195148-eoo5683g1ar0gmlckgq4b79tv91dkuut.apps.googleusercontent.com';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { try { var u = w.Parse.User.current(); return u ? u.id : ''; } catch (_) { return ''; } }
  function msgOf(e) { return String((e && (e.message || e.error)) || e || 'Hata').slice(0, 200); }

  /* ---------- Katalog ---------- */
  var G_CAL = 'https://www.googleapis.com/auth/calendar.events', G_MAIL = 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/gmail.send', G_DRIVE = 'https://www.googleapis.com/auth/drive.metadata.readonly';
  var CATALOG = [
    { id: 'gcal', name: 'Google Takvim', icon: '📅', color: '#4285f4', google: G_CAL, desc: 'Yaklaşan etkinlikleri oku, etkinlik ekle.', actions: [
      { id: 'list', label: 'Yaklaşan etkinlikler' },
      { id: 'create', label: 'Etkinlik ekle', write: true, fields: [{ k: 'title', l: 'Başlık' }, { k: 'start', l: 'Başlangıç (2026-11-10 14:30)' }, { k: 'minutes', l: 'Süre (dakika)', v: '60' }] }] },
    { id: 'gmail', name: 'Gmail', icon: '✉️', color: '#ea4335', google: G_MAIL, desc: 'Son e-postaları oku, taslak oluştur, onayınla e-posta gönder.', actions: [
      { id: 'list', label: 'Son e-postalar' },
      { id: 'send', label: 'E-posta gönder', write: true, fields: [{ k: 'to', l: 'Alıcı' }, { k: 'subject', l: 'Konu' }, { k: 'body', l: 'Mesaj', area: true }] },
      { id: 'draft', label: 'Taslak oluştur', write: true, fields: [{ k: 'to', l: 'Alıcı' }, { k: 'subject', l: 'Konu' }, { k: 'body', l: 'Mesaj', area: true }] }] },
    { id: 'gdrive', name: 'Google Drive', icon: '🗂️', color: '#34a853', google: G_DRIVE, desc: 'Son değişen dosyaları listele (yalnızca okuma).', actions: [{ id: 'list', label: 'Son dosyalar' }] },
    { id: 'github', name: 'GitHub', icon: '🐙', color: '#8b949e', field: { l: 'Kişisel erişim belirteci (PAT)', ph: 'ghp_… veya github_pat_…', help: 'https://github.com/settings/tokens' }, desc: 'Depolarını, sorunları (issue) oku; sorun aç.', actions: [
      { id: 'repos', label: 'Depolarım' },
      { id: 'issues', label: 'Açık sorunlar', fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }] },
      { id: 'file', label: 'Dosya oku', fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }, { k: 'path', l: 'Dosya yolu' }] },
      { id: 'createIssue', label: 'Sorun aç', write: true, fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }, { k: 'title', l: 'Başlık' }, { k: 'body', l: 'Açıklama', area: true }] },
      { id: 'prs', label: 'Açık PR\'lar', fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }] },
      { id: 'commits', label: 'Son commit\'ler', fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }] },
      { id: 'commentIssue', label: 'Sorun/PR\'a yorum', write: true, fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }, { k: 'number', l: 'Numara' }, { k: 'body', l: 'Yorum', area: true }] },
      { id: 'closeIssue', label: 'Sorunu kapat', write: true, fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }, { k: 'number', l: 'Numara' }] },
      { id: 'putFile', label: 'Dosya oluştur/düzenle (commit)', write: true, fields: [{ k: 'repo', l: 'Depo (sahip/ad)' }, { k: 'path', l: 'Dosya yolu' }, { k: 'content', l: 'Yeni içerik', area: true }, { k: 'message', l: 'Commit mesajı' }, { k: 'branch', l: 'Dal (boşsa varsayılan)' }] }] },
    { id: 'slack', name: 'Slack', icon: '💬', color: '#e01e5a', field: { l: 'Gelen webhook adresi', ph: 'https://hooks.slack.com/services/…', help: 'https://api.slack.com/messaging/webhooks' }, desc: 'Kanala mesaj gönder.', actions: [{ id: 'send', label: 'Mesaj gönder', write: true, fields: [{ k: 'text', l: 'Mesaj', area: true }] }] },
    { id: 'discord', name: 'Discord', icon: '🎮', color: '#5865f2', field: { l: 'Webhook adresi', ph: 'https://discord.com/api/webhooks/…', help: 'https://support.discord.com/hc/articles/228383668' }, desc: 'Sunucu kanalına mesaj gönder.', actions: [{ id: 'send', label: 'Mesaj gönder', write: true, fields: [{ k: 'text', l: 'Mesaj', area: true }] }] },
    { id: 'telegram', name: 'Telegram', icon: '✈️', color: '#229ed9', field: { l: 'Bot belirteci', ph: '123456:ABC…', help: 'https://t.me/BotFather' }, desc: 'Botunla kendine/gruba mesaj gönder.', actions: [
      { id: 'me', label: 'Bot bilgisi' },
      { id: 'send', label: 'Mesaj gönder', write: true, fields: [{ k: 'chat_id', l: 'Sohbet kimliği' }, { k: 'text', l: 'Mesaj', area: true }] }] },
    { id: 'notion', name: 'Notion', icon: '📝', color: '#d4d4d8', field: { l: 'Entegrasyon belirteci', ph: 'ntn_… veya secret_…', help: 'https://www.notion.so/profile/integrations' }, desc: 'Sayfalarında ara, yeni sayfa oluştur.', actions: [
      { id: 'search', label: 'Ara', fields: [{ k: 'query', l: 'Aranacak' }] },
      { id: 'createPage', label: 'Sayfa oluştur', write: true, fields: [{ k: 'parent', l: 'Üst sayfa kimliği' }, { k: 'title', l: 'Başlık' }] }] },
    { id: 'back4app', name: 'Back4App', icon: '🗄️', color: '#2ecc71', field: { l: 'uygulamaKimliği:RESTanahtarı', ph: 'APPID:RESTKEY', help: 'https://dashboard.back4app.com' }, desc: 'Kendi Back4App uygulamandaki tabloyu oku (master key KABUL EDİLMEZ).', actions: [{ id: 'list', label: 'Tabloyu listele', fields: [{ k: 'className', l: 'Sınıf adı' }] }] },
    { id: 'webhook', name: 'Genel Webhook', icon: '🔗', color: '#f59e0b', field: { l: 'https webhook adresi', ph: 'https://…', help: '' }, desc: 'Zapier, Make, n8n gibi araçlara tetik gönder (herkese açık https).', actions: [{ id: 'send', label: 'Tetik gönder', write: true, fields: [{ k: 'text', l: 'Mesaj', area: true }] }] }
  ];
  function conn(id) { return CATALOG.filter(function (c) { return c.id === id; })[0]; }

  /* ---------- Depolama (tarayıcıya özel) ---------- */
  function key(id) { return 'aeConn:' + uid() + ':' + id; }
  function readCred(id) {
    var raw = null; try { raw = w.sessionStorage.getItem(key(id)) || w.localStorage.getItem(key(id)); } catch (_) {}
    if (!raw) return null; try { var o = JSON.parse(raw); if (o.exp && o.exp < Date.now()) { forget(id); return null; } return o; } catch (_) { return null; }
  }
  function saveCred(id, o, remember) {
    var s = JSON.stringify(o); try { w.sessionStorage.setItem(key(id), s); if (remember) w.localStorage.setItem(key(id), s); else w.localStorage.removeItem(key(id)); } catch (_) {}
  }
  function forget(id) { try { w.sessionStorage.removeItem(key(id)); w.localStorage.removeItem(key(id)); } catch (_) {} }
  function audit(line) { try { var k = 'aeConnAudit:' + uid(), a = JSON.parse(w.localStorage.getItem(k) || '[]'); a.unshift(new Date().toLocaleString('tr-TR') + ' · ' + line); w.localStorage.setItem(k, JSON.stringify(a.slice(0, 40))); } catch (_) {} }
  function auditList() { try { return JSON.parse(w.localStorage.getItem('aeConnAudit:' + uid()) || '[]'); } catch (_) { return []; } }

  /* ---------- Google (tarayıcıdan doğrudan) ---------- */
  function googleToken(c) {
    return new Promise(function (resolve, reject) {
      var cur = readCred(c.id); if (cur && cur.token) return resolve(cur.token);
      if (!(w.google && w.google.accounts && w.google.accounts.oauth2)) return reject(new Error('Google giriş betiği yüklenemedi. Sayfayı yenile.'));
      try {
        var tc = w.google.accounts.oauth2.initTokenClient({ client_id: GOOGLE_CLIENT, scope: c.google, callback: function (r) {
          if (r && r.access_token) { saveCred(c.id, { token: r.access_token, exp: Date.now() + (Math.max(60, (r.expires_in || 3600) - 60)) * 1000 }, false); resolve(r.access_token); }
          else reject(new Error((r && (r.error_description || r.error)) || 'Google izni verilmedi.'));
        }, error_callback: function (e) { reject(new Error('Google izni verilmedi' + (e && e.type ? ' (' + e.type + ')' : '') + '.')); } });
        tc.requestAccessToken({ prompt: '' });
      } catch (e) { reject(e); }
    });
  }
  async function gfetch(c, url, opt) {
    var t = await googleToken(c); opt = opt || {}; opt.headers = Object.assign({ Authorization: 'Bearer ' + t }, opt.headers || {});
    var r = await fetch(url, opt); var j = await r.json().catch(function () { return {}; });
    if (r.status === 401) forget(c.id);
    if (!r.ok) throw new Error((j.error && (j.error.message || j.error.status)) || ('Google ' + r.status));
    return j;
  }
  function b64url(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function mimeHeader(s) { return /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + btoa(unescape(encodeURIComponent(s))) + '?='; }
  async function runGoogle(c, action, a) {
    if (c.id === 'gcal') {
      if (action === 'list') { var j = await gfetch(c, 'https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=10&timeMin=' + encodeURIComponent(new Date().toISOString())); return { type: 'cal', items: j.items || [] }; }
      if (action === 'create') {
        var st = new Date(String(a.start || '').replace(' ', 'T')); if (isNaN(st)) throw new Error('Başlangıç biçimi: 2026-11-10 14:30');
        var en = new Date(st.getTime() + Math.max(5, Math.min(parseInt(a.minutes, 10) || 60, 1440)) * 60000);
        var ev = await gfetch(c, 'https://www.googleapis.com/calendar/v3/calendars/primary/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary: String(a.title || 'AETHRION etkinliği').slice(0, 200), start: { dateTime: st.toISOString() }, end: { dateTime: en.toISOString() } }) });
        return { type: 'text', text: 'Etkinlik eklendi: ' + (ev.summary || '') + (ev.htmlLink ? ' · ' + ev.htmlLink : '') };
      }
    }
    if (c.id === 'gmail') {
      if (action === 'list') {
        var l = await gfetch(c, 'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8&labelIds=INBOX'), out = [];
        for (var i = 0; i < (l.messages || []).length; i++) {
          var m = await gfetch(c, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/' + l.messages[i].id + '?format=metadata&metadataHeaders=Subject&metadataHeaders=From');
          var h = {}; ((m.payload && m.payload.headers) || []).forEach(function (x) { h[x.name] = x.value; });
          out.push({ from: h.From || '', subject: h.Subject || '(konu yok)', snippet: m.snippet || '' });
        }
        return { type: 'mail', items: out };
      }
      if (action === 'send') {
        var to2 = String(a.to || '').trim(); if (!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(to2)) throw new Error('Alıcı adresi geçersiz.');
        var raw2 = 'To: ' + to2 + '\r\nSubject: ' + mimeHeader(String(a.subject || 'AETHRION').replace(/[\r\n]/g, ' ').slice(0, 200)) + '\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n' + String(a.body || '').slice(0, 8000);
        try { await gfetch(c, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw: b64url(raw2) }) }); }
        catch (e3) { if (/insufficient|scope|permission/i.test(String(e3 && e3.message))) { forget(c.id); throw new Error('Gmail gönderme izni verilmemiş. Eklentiyi yeniden bağla ve “e-posta gönder” iznini onayla.'); } throw e3; }
        return { type: 'text', text: 'E-posta gönderildi ✅ (' + to2 + ')' };
      }
      if (action === 'draft') {
        var to = String(a.to || '').trim(); if (!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(to)) throw new Error('Alıcı adresi geçersiz.');
        var raw = 'To: ' + to + '\r\nSubject: ' + mimeHeader(String(a.subject || '').replace(/[\r\n]/g, ' ').slice(0, 200)) + '\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n' + String(a.body || '').slice(0, 8000);
        await gfetch(c, 'https://gmail.googleapis.com/gmail/v1/users/me/drafts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: { raw: b64url(raw) } }) });
        return { type: 'text', text: 'Taslak Gmail\'inde oluşturuldu (göndermedim; kontrol edip sen gönder).' };
      }
    }
    if (c.id === 'gdrive' && action === 'list') { var f = await gfetch(c, 'https://www.googleapis.com/drive/v3/files?pageSize=10&orderBy=modifiedTime%20desc&fields=files(name,mimeType,modifiedTime,webViewLink)'); return { type: 'drive', items: f.files || [] }; }
    throw new Error('Bilinmeyen eylem.');
  }

  /* ---------- Vekil (Back4App) eklentileri ---------- */
  async function runProxy(c, action, a, confirmed) {
    var cr = readCred(c.id); if (!cr || !cr.token) throw new Error(c.name + ' bağlı değil.');
    var r = await w.Parse.Cloud.run('aethrionConnectorProxy', { connector: c.id, action: action, token: cr.token, args: a, confirmed: confirmed === true });
    if (!r || r.success !== true) throw new Error((r && r.error) || 'Eklenti isteği başarısız.');
    var data; try { data = JSON.parse(r.data); } catch (_) { data = r.data; }
    if (c.id === 'github' && action === 'repos' && Array.isArray(data)) return { type: 'list', items: data.map(function (x) { return x.full_name + (x.private ? ' 🔒' : '') + (x.description ? ' — ' + x.description : ''); }) };
    if (c.id === 'github' && action === 'issues' && Array.isArray(data)) return { type: 'list', items: data.map(function (x) { return '#' + x.number + ' ' + x.title; }), empty: 'Açık sorun yok.' };
    if (c.id === 'github' && action === 'file' && data && data.content) { try { return { type: 'text', text: decodeURIComponent(escape(atob(String(data.content).replace(/\s/g, '')))).slice(0, 6000) }; } catch (_) {} }
    if (c.id === 'github' && action === 'prs' && Array.isArray(data)) return { type: 'list', items: data.map(function (x) { return '#' + x.number + ' ' + x.title; }), empty: 'Açık PR yok.' };
    if (c.id === 'github' && action === 'commits' && Array.isArray(data)) return { type: 'list', items: data.map(function (x) { return (x.sha || '').slice(0, 7) + ' ' + String((x.commit && x.commit.message) || '').split('\n')[0]; }) };
    if (c.id === 'github' && action === 'putFile' && data) return { type: 'text', text: 'Dosya commit edildi ✅ ' + ((data.commit && data.commit.html_url) || '') };
    if (c.id === 'github' && action === 'commentIssue' && data) return { type: 'text', text: 'Yorum eklendi ✅ ' + (data.html_url || '') };
    if (c.id === 'github' && action === 'closeIssue' && data) return { type: 'text', text: 'Kapatıldı ✅ #' + data.number };
    if (c.id === 'github' && action === 'createIssue' && data) return { type: 'text', text: 'Sorun açıldı: ' + (data.html_url || '#' + data.number) };
    if (c.id === 'notion' && action === 'search' && data && Array.isArray(data.results)) return { type: 'list', items: data.results.map(function (x) { var t = x.properties && Object.keys(x.properties).map(function (k) { var p = x.properties[k]; return p && p.title && p.title[0] && p.title[0].plain_text; }).filter(Boolean)[0]; return (t || (x.object + ' ' + String(x.id).slice(0, 8))) + (x.url ? ' — ' + x.url : ''); }), empty: 'Sonuç yok.' };
    if (c.id === 'back4app' && data && Array.isArray(data.results)) return { type: 'json', data: data.results };
    if (c.id === 'telegram' && action === 'me' && data && data.result) return { type: 'text', text: 'Bot: @' + data.result.username };
    if (action === 'send' || action === 'createPage') return { type: 'text', text: 'Gönderildi ✅' };
    return { type: 'json', data: data };
  }
  async function run(id, action, args, opt) {
    opt = opt || {}; var c = conn(id); if (!c) throw new Error('Eklenti bulunamadı.');
    var act = c.actions.filter(function (x) { return x.id === action; })[0]; if (!act) throw new Error('Eylem bulunamadı.');
    if (act.write) {
      var cr = readCred(c.id); if (!(cr && cr.write) && !opt.chatApproved && !c.google) throw new Error('Bu eklenti için YAZMA izni kapalı. Eklenti kartından "Yazma izni" aç.');
      if (!opt.skipConfirm && !opt.chatApproved && !w.confirm('AETHRION ' + c.name + ' üzerinde şu işlemi yapmak istiyor:\n\n' + act.label + '\n' + JSON.stringify(args || {}).slice(0, 300) + '\n\nOnaylıyor musun?')) throw new Error('İşlemi onaylamadın; hiçbir şey yapılmadı.');
    }
    var res = c.google ? await runGoogle(c, action, args || {}) : await runProxy(c, action, args || {}, !!act.write);
    audit(c.name + ' · ' + act.label + (act.write ? ' (yazma)' : '')); return res;
  }
  function render(res) {
    if (!res) return '';
    if (res.type === 'text') return esc(res.text).replace(/\n/g, '<br>');
    if (res.type === 'list') return res.items.length ? '<ul>' + res.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : esc(res.empty || 'Kayıt yok.');
    if (res.type === 'cal') return res.items.length ? '<ul>' + res.items.map(function (e) { var s = (e.start && (e.start.dateTime || e.start.date)) || ''; return '<li><b>' + esc(e.summary || '(başlıksız)') + '</b> · ' + esc(s ? new Date(s).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: e.start.dateTime ? 'short' : undefined }) : '') + '</li>'; }).join('') + '</ul>' : 'Yaklaşan etkinlik yok.';
    if (res.type === 'mail') return res.items.length ? '<ul>' + res.items.map(function (m) { return '<li><b>' + esc(m.subject) + '</b><br><small>' + esc(m.from) + ' — ' + esc(m.snippet.slice(0, 110)) + '</small></li>'; }).join('') + '</ul>' : 'Gelen kutusu boş.';
    if (res.type === 'drive') return res.items.length ? '<ul>' + res.items.map(function (f) { return '<li>' + esc(f.name) + ' <small>' + esc(new Date(f.modifiedTime).toLocaleDateString('tr-TR')) + '</small></li>'; }).join('') + '</ul>' : 'Dosya yok.';
    return '<pre>' + esc(JSON.stringify(res.data, null, 2).slice(0, 4000)) + '</pre>';
  }

  /* ---------- Panel ---------- */
  var P = null;
  function styles() {
    if (!d.getElementById('aeCnChatStyle')) { var cs = d.createElement('style'); cs.id = 'aeCnChatStyle'; cs.textContent = '.aecn-chat-card{display:grid;gap:6px;background:#0b1424;border:1px solid #3d86ff66;border-radius:14px;padding:12px 14px;color:#e8f1ff}.aecn-chat-card small{color:#9fb1ca}.aecn-chat-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}.aecn-chat-btn{border:1px solid #27405f;background:#102039;color:#e8f1ff;border-radius:10px;padding:8px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aecn-chat-btn.pri{background:linear-gradient(135deg,#0f9d6b,#17c48a);border:0;color:#fff}'; d.head.appendChild(cs); }
    if (d.getElementById('aeCnStyles')) return;
    var s = d.createElement('style'); s.id = 'aeCnStyles';
    s.textContent = '.aecn{max-width:1100px;margin:0 auto}.aecn-hero{border:1px solid #9bbce32b;border-radius:18px;padding:18px 20px;background:linear-gradient(135deg,#0d1a30,#101a2e 60%,#14203a);margin-bottom:16px}.aecn-hero h2{margin:0 0 4px;font-size:22px}.aecn-hero p{margin:4px 0;color:#9fb1ca;font-size:13px}' +
      '.aecn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}.aecn-card{border:1px solid #9bbce32b;border-radius:16px;background:#0b1424;padding:16px;display:flex;flex-direction:column;gap:8px;border-top:3px solid var(--c,#4285f4)}' +
      '.aecn-card h3{margin:0;font-size:16px;display:flex;align-items:center;gap:8px}.aecn-card p{margin:0;color:#9fb1ca;font-size:12.5px;flex:1}.aecn-chip{margin-left:auto;font:700 10px Inter,system-ui;border-radius:99px;padding:3px 8px;background:#ffffff12;color:#9fb1ca}.aecn-chip.on{background:#2ee59d22;color:#2ee59d}' +
      '.aecn button,.aecn select{font:700 12px Inter,system-ui,sans-serif;border-radius:10px;border:1px solid #9bbce344;background:#ffffff0d;color:#e8f1ff;padding:8px 11px;cursor:pointer}.aecn .pri{background:linear-gradient(135deg,#2c64d8,#3d86ff);border:0}.aecn .dng{color:#ff8a8a}' +
      '.aecn input[type=text],.aecn input[type=password],.aecn textarea{width:100%;box-sizing:border-box;border:1px solid #9bbce344;border-radius:10px;background:#07101f;color:#e8f1ff;padding:9px;font:inherit;font-size:13px;margin:4px 0}.aecn label{font-size:12px;color:#9fb1ca;display:block;margin-top:6px}' +
      '.aecn-box{border:1px solid #9bbce32b;border-radius:14px;background:#08111f;padding:14px;margin-top:14px}.aecn-out{margin-top:10px;font-size:13px;line-height:1.55}.aecn-out ul{padding-left:18px;margin:6px 0}.aecn-out pre{white-space:pre-wrap;word-break:break-word;background:#050b16;border-radius:10px;padding:10px;font-size:12px}.aecn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.aecn small{color:#9fb1ca}';
    d.head.appendChild(s);
  }
  function build(label, m) {
    styles();
    var st = P.stage(); P.setHead(st, label, 'E-posta, takvim, GitHub, Slack, Notion ve daha fazlası — izin senin, onay her yazma işleminde', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    if (!P.curUser()) { body.innerHTML = '<div class="aecn"><div class="aecn-hero"><h2>🔌 JARVIS Eklentileri</h2><p>Eklentileri kullanmak için giriş yapmalısın.</p><button class="pri" type="button" id="aeCnLogin">Giriş yap</button></div></div>'; var b = body.querySelector('#aeCnLogin'); if (b) b.onclick = function () { if (typeof w.openAuthModal === 'function') w.openAuthModal('login'); }; return true; }
    body.innerHTML = '<div class="aecn"><div class="aecn-hero"><h2>🔌 JARVIS Eklentileri</h2><p>JARVIS\'i hesaplarına bağla. Sen izin verirsin; <b>okuma</b> serbesttir, <b>yazma</b> eylemleri ayrı izin ister ve her seferinde onayına sunulur.</p><p>JARVIS sohbetinde <code>@github repos</code>, <code>@takvim</code>, <code>@gmail</code>, <code>@drive</code> gibi komutlarla da kullanabilirsin.</p></div><div class="aecn-grid" id="aeCnGrid"></div><div id="aeCnWork"></div><div class="aecn-box"><b>İşlem geçmişi (bu tarayıcı)</b><div id="aeCnAudit" class="aecn-out"></div></div></div>';
    var grid = body.querySelector('#aeCnGrid'), work = body.querySelector('#aeCnWork');
    function paintAudit() { var a = auditList(); body.querySelector('#aeCnAudit').innerHTML = a.length ? '<ul>' + a.slice(0, 12).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<small>Henüz işlem yok.</small>'; }
    function paint() {
      grid.innerHTML = '';
      CATALOG.forEach(function (c) {
        var cr = readCred(c.id), on = !!(cr && cr.token), card = d.createElement('div'); card.className = 'aecn-card'; card.style.setProperty('--c', c.color);
        card.innerHTML = '<h3><span>' + c.icon + '</span>' + esc(c.name) + '<span class="aecn-chip' + (on ? ' on' : '') + '">' + (on ? 'Bağlı' : 'Bağlı değil') + '</span></h3><p>' + esc(c.desc) + '</p><div class="aecn-row"></div>';
        var row = card.querySelector('.aecn-row');
        function btn(t, cls, fn) { var b = d.createElement('button'); b.type = 'button'; b.textContent = t; if (cls) b.className = cls; b.onclick = fn; row.appendChild(b); }
        if (!on) btn(c.google ? 'Google ile bağlan' : 'Bağlan', 'pri', function () { connect(c); });
        else { btn('Kullan', 'pri', function () { use(c); }); btn('Kaldır', 'dng', function () { forget(c.id); audit(c.name + ' bağlantısı kaldırıldı'); paint(); paintAudit(); work.innerHTML = ''; }); }
        grid.appendChild(card);
      });
    }
    async function connect(c) {
      if (c.google) { try { await googleToken(c); P.note(c.name + ' bağlandı.', 'success'); audit(c.name + ' bağlandı'); paint(); paintAudit(); use(c); } catch (e) { P.note(msgOf(e), 'error'); work.innerHTML = '<div class="aecn-box"><b>Google izni alınamadı</b><div class="aecn-out">' + esc(msgOf(e)) + '<br><small>Google Cloud Console\'da bu OAuth istemcisine ilgili kapsamların ve test kullanıcılarının eklenmiş olması gerekir.</small></div></div>'; } return; }
      work.innerHTML = '<div class="aecn-box"><b>' + c.icon + ' ' + esc(c.name) + ' bağla</b><label>' + esc(c.field.l) + '<input type="password" id="aeCnTok" autocomplete="off" placeholder="' + esc(c.field.ph) + '"></label>' +
        (c.field.help ? '<small>Nereden alınır: <a href="' + esc(c.field.help) + '" target="_blank" rel="noopener" style="color:#9af3ff">' + esc(c.field.help) + '</a></small>' : '') +
        '<label><input type="checkbox" id="aeCnRem"> Bu tarayıcıda hatırla (paylaşılan bilgisayarda işaretleme)</label><label><input type="checkbox" id="aeCnW"> Yazma izni ver (mesaj gönderme, sorun/sayfa oluşturma… her seferinde ayrıca onay sorulur)</label>' +
        '<div class="aecn-row" style="margin-top:10px"><button class="pri" type="button" id="aeCnSave">Bağla</button><button type="button" id="aeCnCancel">Vazgeç</button></div><small>Belirteç yalnızca bu tarayıcıda tutulur; AETHRION sunucusuna yalnızca istek anında gider ve kaydedilmez.</small></div>';
      work.querySelector('#aeCnCancel').onclick = function () { work.innerHTML = ''; };
      work.querySelector('#aeCnSave').onclick = function () {
        var t = work.querySelector('#aeCnTok').value.trim(); if (!t) { P.note('Değer boş olamaz.', 'error'); return; }
        saveCred(c.id, { token: t, write: work.querySelector('#aeCnW').checked }, work.querySelector('#aeCnRem').checked); audit(c.name + ' bağlandı'); P.note(c.name + ' bağlandı.', 'success'); work.innerHTML = ''; paint(); paintAudit(); use(c);
      };
    }
    function use(c) {
      var cr = readCred(c.id) || {};
      work.innerHTML = '<div class="aecn-box"><b>' + c.icon + ' ' + esc(c.name) + '</b>' + (!c.google ? '<label><input type="checkbox" id="aeCnWt"' + (cr.write ? ' checked' : '') + '> Yazma izni</label>' : (c.actions.some(function (x) { return x.write; }) ? '<label><input type="checkbox" id="aeCnWt"' + (cr.write ? ' checked' : '') + '> Yazma izni (takvim/taslak oluşturma)</label>' : '')) +
        '<div class="aecn-row" id="aeCnActs" style="margin-top:8px"></div><div id="aeCnForm"></div><div class="aecn-out" id="aeCnOut"></div></div>';
      var wt = work.querySelector('#aeCnWt'); if (wt) wt.onchange = function () { var o = readCred(c.id) || {}; o.write = wt.checked; saveCred(c.id, o, !!(function () { try { return w.localStorage.getItem(key(c.id)); } catch (_) { return null; } })()); };
      var acts = work.querySelector('#aeCnActs'), form = work.querySelector('#aeCnForm'), out = work.querySelector('#aeCnOut');
      c.actions.forEach(function (a) {
        var b = d.createElement('button'); b.type = 'button'; b.textContent = (a.write ? '✍️ ' : '👁️ ') + a.label; if (!a.fields) b.className = 'pri';
        b.onclick = function () {
          out.innerHTML = ''; form.innerHTML = '';
          if (!a.fields) return exec(a, {});
          form.innerHTML = a.fields.map(function (f) { return '<label>' + esc(f.l) + (f.area ? '<textarea data-k="' + f.k + '" rows="3"></textarea>' : '<input type="text" data-k="' + f.k + '" value="' + esc(f.v || '') + '">') + '</label>'; }).join('') + '<div class="aecn-row" style="margin-top:8px"><button class="pri" type="button" id="aeCnGo">Çalıştır</button></div>';
          form.querySelector('#aeCnGo').onclick = function () { var args = {}; form.querySelectorAll('[data-k]').forEach(function (i) { args[i.getAttribute('data-k')] = i.value; }); exec(a, args); };
        };
        acts.appendChild(b);
      });
      async function exec(a, args) {
        out.innerHTML = '<small>Çalışıyor…</small>';
        try { out.innerHTML = render(await run(c.id, a.id, args)); } catch (e) { out.innerHTML = '<span style="color:#ff8a8a">' + esc(msgOf(e)) + '</span>'; }
        paintAudit();
      }
    }
    paint(); paintAudit();
    return true;
  }
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin['JARVIS Eklentileri'] = build; P.builtin['Eklentiler'] = build; } else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250); })(0);

  /* ---------- JARVIS sohbetinde @komutlar ---------- */
  var ALIAS = { takvim: ['gcal', 'list'], gmail: ['gmail', 'list'], eposta: ['gmail', 'list'], drive: ['gdrive', 'list'] };
  function jvReply(html) {
    var list = d.getElementById('aeJvMessages'); if (!list) return;
    var n = d.createElement('div'); n.className = 'ae-jv-message ae-jv-assistant'; n.innerHTML = '<span class="ae-jv-label">EKLENTİ</span><div class="ae-jv-body">' + html + '</div>'; list.appendChild(n); list.scrollTop = list.scrollHeight;
  }
  /* ---------- Doğal Türkçe komutlar (@ gerekmez) ---------- */
  var EMAIL_RE = /[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]+/, REPO_RE = /\b([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\b/;
  function afterColon(t, keys) { var m = new RegExp('(?:' + keys + ')\\s*[:=]\\s*([\\s\\S]*)', 'i').exec(t); return m ? m[1].trim() : ''; }
  function parseWhen(t) {
    var now = new Date(), day = null, m;
    if (/yarın/i.test(t)) { day = new Date(now.getTime() + 864e5); } else if (/bugün/i.test(t)) { day = new Date(now); }
    else if ((m = /(\d{4})-(\d{2})-(\d{2})/.exec(t))) day = new Date(+m[1], +m[2] - 1, +m[3]);
    else if ((m = /(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/.exec(t))) day = new Date(+m[3], +m[2] - 1, +m[1]);
    var hm = /(\d{1,2})[:.](\d{2})/.exec(t.replace(/(\d{4})-(\d{2})-(\d{2})/, '').replace(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/, ''));
    if (!day) return null; var h = hm ? +hm[1] : 9, mi = hm ? +hm[2] : 0;
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return day.getFullYear() + '-' + p2(day.getMonth() + 1) + '-' + p2(day.getDate()) + ' ' + p2(h) + ':' + p2(mi);
  }
  function nlIntent(raw) {
    var t = String(raw || '').trim(); if (!t || t.length > 6000 || t.charAt(0) === '@') return null;
    var low = t.toLocaleLowerCase('tr-TR'), m, em = EMAIL_RE.exec(t);
    /* e-posta gönder */
    if (em && /(mail|e-?posta|eposta|mesaj)/.test(low) && /(gönder|gonder|yolla|at\b|ilet)/.test(low)) {
      var subj = afterColon(t, 'konu'), body = afterColon(t, 'mesaj|içerik|icerik|metin|gövde');
      if (subj) { subj = subj.split(/\s+(?:mesaj|içerik|icerik|metin|gövde)\s*[:=]/i)[0].trim(); }
      if (!body) { var rest = t.replace(em[0], ' ').replace(/(adresine|adrese|kişisine|\bne\b|\bbir\b|mail|e-?posta|eposta|gönder|gonder|yolla|ilet|konu\s*[:=][^\n]*)/gi, ' ').replace(/\s+/g, ' ').trim(); body = rest; }
      if (!subj) subj = (body || 'AETHRION').split(/\s+/).slice(0, 7).join(' ');
      return { id: 'gmail', act: 'send', args: { to: em[0], subject: subj, body: body || subj }, label: 'E-posta gönder → ' + em[0] };
    }
    if (/(gelen kutu|son (mail|e-?posta)|e-?postalarım|maillerim|mailleri(mi)? (oku|göster|listele)|yeni mail)/.test(low)) return { id: 'gmail', act: 'list', args: {}, label: 'Son e-postalar' };
    if (/(takvime? ekle|etkinlik ekle|randevu ekle|toplantı ekle)/.test(low)) {
      var when = parseWhen(t); if (!when) return { error: 'Takvim için tarih/saat gerekli. Örnek: “takvime ekle: Toplantı yarın 14:30”.' };
      var title = (afterColon(t, 'ekle|başlık|baslik') || t).replace(/(\byarın\b|\bbugün\b|\d{4}-\d{2}-\d{2}|\d{1,2}[.\/]\d{1,2}[.\/]\d{4}|\d{1,2}[:.]\d{2}|\btakvime?\b|\bekle\b|\bsaat\b)/gi, ' ').replace(/\s+/g, ' ').trim() || 'AETHRION etkinliği';
      return { id: 'gcal', act: 'create', args: { title: title, start: when, minutes: '60' }, label: 'Takvime ekle: ' + title + ' · ' + when };
    }
    if (/(takvimim|takvimi göster|bugün ne var|yaklaşan etkinlik|programım|etkinliklerim)/.test(low)) return { id: 'gcal', act: 'list', args: {}, label: 'Yaklaşan etkinlikler' };
    if (/(drive (dosya|son)|drive.?da|dosyalarım)/.test(low) && /drive/.test(low)) return { id: 'gdrive', act: 'list', args: {}, label: 'Son Drive dosyaları' };
    /* GitHub */
    var rm = REPO_RE.exec(t.replace(/https?:\/\/\S+/g, ' ')), repo = rm && !/@/.test(rm[0]) && rm[1].indexOf('.') !== 0 ? rm[1] : '';
    if (/(github|depo|repo)/.test(low) || repo) {
      if (/(repolarım|depolarım|repolarımı|depolarımı|repo listesi|depo listesi)/.test(low) && !repo) return { id: 'github', act: 'repos', args: {}, label: 'GitHub depolarım' };
      if (repo) {
        var pm = /(?:^|\s)([\w.-]+(?:\/[\w.-]+)*\.[A-Za-z0-9]{1,8}|(?:[\w.-]+\/)+[\w.-]+)(?=\s|$|:)/g, path = '', mm;
        var cleaned = t.replace(repo, ' ');
        while ((mm = pm.exec(cleaned))) { if (/\.[A-Za-z0-9]{1,8}$/.test(mm[1]) || mm[1].indexOf('/') !== -1) { path = mm[1]; break; } }
        var num = (/#(\d+)/.exec(t) || /(\d+)\s*(?:numaralı|nolu)/.exec(t) || [])[1];
        if (/(dosya|dosyayı|dosyasını|file)?.*(düzenle|duzenle|güncelle|guncelle|oluştur|olustur|yaz\b|değiştir|degistir|commit)/.test(low) && path && /(:|```)/.test(t)) {
          var content = /```(?:\w+)?\n?([\s\S]*?)```/.exec(t); content = content ? content[1] : t.slice(t.indexOf(':', t.indexOf(path)) + 1).trim();
          return { id: 'github', act: 'putFile', args: { repo: repo, path: path, content: content, message: afterColon(t, 'commit|mesajı') || ('AETHRION: ' + path + ' güncellendi') }, label: 'GitHub dosyası yaz: ' + repo + '/' + path };
        }
        if (num && /(yorum)/.test(low)) return { id: 'github', act: 'commentIssue', args: { repo: repo, number: num, body: afterColon(t, 'yorum') || t }, label: 'Yorum ekle: ' + repo + ' #' + num };
        if (num && /(kapat)/.test(low)) return { id: 'github', act: 'closeIssue', args: { repo: repo, number: num }, label: 'Kapat: ' + repo + ' #' + num };
        if (/(issue|sorun)/.test(low) && /(aç|ac\b|oluştur|olustur|yeni)/.test(low) && /[:|]/.test(t)) { var tb = afterColon(t, 'aç|ac|oluştur|olustur|issue|sorun|başlık|baslik').split('|'); return { id: 'github', act: 'createIssue', args: { repo: repo, title: (tb[0] || '').trim() || 'Yeni sorun', body: (tb[1] || '').trim() }, label: 'Issue aç: ' + repo }; }
        if (/(pr\b|pull|çekme)/.test(low)) return { id: 'github', act: 'prs', args: { repo: repo }, label: 'Açık PR\'lar: ' + repo };
        if (/(commit|değişiklik)/.test(low) && !/(yaz|düzenle)/.test(low)) return { id: 'github', act: 'commits', args: { repo: repo }, label: 'Son commit\'ler: ' + repo };
        if (/(issue|sorun)/.test(low)) return { id: 'github', act: 'issues', args: { repo: repo }, label: 'Açık sorunlar: ' + repo };
        if (path && /(oku|göster|goster|aç\b|içeriği|icerigi|bak)/.test(low)) return { id: 'github', act: 'file', args: { repo: repo, path: path }, label: 'Dosya oku: ' + repo + '/' + path };
      }
    }
    /* Slack / Discord / Telegram / webhook / Notion */
    if (/(slack|discord|telegram|webhook)/.test(low) && /(mesaj|gönder|gonder|yaz|ilet|bildir)/.test(low)) {
      var kind = /slack/.test(low) ? 'slack' : /discord/.test(low) ? 'discord' : /telegram/.test(low) ? 'telegram' : 'webhook';
      var msg = afterColon(t, 'mesaj|metin|yaz|gönder|gonder') || t;
      var args = { text: msg };
      if (kind === 'telegram') { var cid = /(?:sohbet|chat)\s*(?:id|kimliği)?\s*[:=]?\s*(-?\d{4,})/i.exec(t); if (!cid) return { error: 'Telegram için sohbet kimliği gerekli. Örnek: “telegram sohbet 123456789 mesaj: Merhaba”.' }; args.chat_id = cid[1]; }
      return { id: kind, act: 'send', args: args, label: conn(kind).name + ' mesajı: ' + msg.slice(0, 80) };
    }
    if (/notion/.test(low) && /(ara|bul)/.test(low)) return { id: 'notion', act: 'search', args: { query: afterColon(t, 'ara|bul') || t.replace(/notion.?(da|de)?|ara|bul/gi, '').trim() }, label: 'Notion araması' };
    return null;
  }
  var pending = {}, pendSeq = 0;
  function openConnPanel() { try { if (w.aethrionOpenFeature) w.aethrionOpenFeature('JARVIS Eklentileri'); } catch (_) {} }
  async function runIntent(it, reply) {
    var c = conn(it.id), act = c.actions.filter(function (x) { return x.id === it.act; })[0];
    if (!readCred(it.id) && !c.google) { reply('<b>' + esc(c.name) + '</b> bağlı değil. <button type="button" class="aecn-chat-btn" data-aecn-open="1">Eklentileri aç</button>'); return true; }
    if (act && act.write) {
      var id = 'p' + (++pendSeq); pending[id] = { it: it, reply: reply };
      var sum = Object.keys(it.args).map(function (k) { return '<div><small>' + esc(k) + ':</small> ' + esc(String(it.args[k]).slice(0, 400)) + '</div>'; }).join('');
      reply('<div class="aecn-chat-card"><b>' + c.icon + ' ' + esc(it.label) + '</b>' + sum + '<div class="aecn-chat-row"><button type="button" class="aecn-chat-btn pri" data-aecn-ok="' + id + '">✅ Onayla ve yap</button><button type="button" class="aecn-chat-btn" data-aecn-no="' + id + '">✖ Vazgeç</button></div><small>Onaylamadan hiçbir şey gönderilmez veya değiştirilmez.</small></div>');
      return true;
    }
    reply('<small>' + esc(c.name) + ' çalışıyor…</small>');
    try { reply(render(await run(it.id, it.act, it.args))); } catch (e) { reply('<span style="color:#ff8a8a">' + esc(msgOf(e)) + '</span>'); }
    return true;
  }
  d.addEventListener('click', async function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-aecn-ok],[data-aecn-no],[data-aecn-open]'); if (!b) return;
    if (b.hasAttribute('data-aecn-open')) { openConnPanel(); return; }
    var id = b.getAttribute('data-aecn-ok') || b.getAttribute('data-aecn-no'), p = pending[id]; if (!p) return; delete pending[id];
    if (b.hasAttribute('data-aecn-no')) { p.reply('İptal edildi; hiçbir şey yapılmadı.'); return; }
    p.reply('<small>Yapılıyor…</small>');
    try { p.reply(render(await run(p.it.id, p.it.act, p.it.args, { chatApproved: true }))); } catch (er) { p.reply('<span style="color:#ff8a8a">' + esc(msgOf(er)) + '</span>'); }
  }, true);
  function isConnText(t) { t = String(t || ''); if (t.charAt(0) === '@') return true; try { return !!nlIntent(t); } catch (_) { return false; } }
  async function handleText(text, reply) {
    if (String(text).trim().charAt(0) === '@') return atCommand(text, reply);
    var it = nlIntent(text); if (!it) return false;
    if (it.error) { reply(esc(it.error)); return true; }
    return runIntent(it, reply);
  }
  async function atCommand(text, jvReply) {
    var m = /^@(\S+)\s*(.*)$/s.exec(text.trim()); if (!m) return false;
    var name = m[1].toLowerCase(), rest = m[2].trim();
    try {
      if (name === 'ozet' || name === 'özet' || name === 'brifing') {
        var parts2 = [], any = false;
        for (var q2 of [['gcal', '📅 Takvim'], ['gmail', '✉️ E-posta'], ['gdrive', '🗂️ Son dosyalar']]) {
          if (!readCred(q2[0])) continue; any = true;
          try { parts2.push('<b>' + q2[1] + '</b>' + render(await run(q2[0], 'list', {}))); } catch (e2) { parts2.push('<b>' + q2[1] + '</b> ' + esc(msgOf(e2))); }
        }
        jvReply(any ? parts2.join('<br>') : 'Özet için en az bir Google eklentisi bağla (JARVIS Eklentileri paneli).'); return true;
      }
      if (name === 'eklentiler') { jvReply('Bağlı eklentiler: ' + (CATALOG.filter(function (c) { return readCred(c.id); }).map(function (c) { return esc(c.name); }).join(', ') || 'yok') + '. Bağlamak için <b>JARVIS Eklentileri</b> panelini aç.'); return true; }
      var id, act, args = {};
      if (ALIAS[name]) { id = ALIAS[name][0]; act = ALIAS[name][1]; }
      else if (conn(name)) {
        id = name; var parts = rest.split(/\s+/); var verb = (parts.shift() || '').toLowerCase(); rest = parts.join(' ');
        var map = { repos: 'repos', issues: 'issues', sorunlar: 'issues', dosya: 'file', ara: 'search', mesaj: 'send', gonder: 'send', gönder: 'send', bilgi: 'me', liste: 'list', sorunac: 'createIssue' };
        act = map[verb]; if (!act) { jvReply('Kullanım: <code>@' + esc(name) + ' ' + esc(conn(id).actions.map(function (a) { return a.id; }).join('|')) + '</code>'); return true; }
        if (act === 'issues') args.repo = rest.split(/\s+/)[0];
        if (act === 'file') { var q = rest.split(/\s+/); args.repo = q[0]; args.path = q[1]; }
        if (act === 'search') args.query = rest;
        if (act === 'send') { args.text = rest; if (id === 'telegram') { var t = rest.split(/\s+/); args.chat_id = t.shift(); args.text = t.join(' '); } }
        if (act === 'list') args.className = rest.split(/\s+/)[0];
      } else return false;
      if (!readCred(id)) { jvReply(esc(conn(id).name) + ' bağlı değil. <b>JARVIS Eklentileri</b> panelinden bağla.'); return true; }
      jvReply('<small>' + esc(conn(id).name) + ' çalışıyor…</small>');
      var res = await run(id, act, args); jvReply(render(res));
    } catch (e) { jvReply('<span style="color:#ff8a8a">' + esc(msgOf(e)) + '</span>'); }
    return true;
  }
  d.addEventListener('submit', function (e) {
    if (!e.target || e.target.id !== 'aeJvForm') return;
    var input = d.getElementById('aeJvInput'), t = input && input.value.trim();
    if (!t || !isConnText(t)) return;
    e.preventDefault(); e.stopImmediatePropagation(); input.value = '';
    var list = d.getElementById('aeJvMessages'); if (list) { var u = d.createElement('div'); u.className = 'ae-jv-message ae-jv-user'; u.innerHTML = '<span class="ae-jv-label">SEN</span><p class="ae-jv-body">' + esc(t) + '</p>'; list.appendChild(u); }
    handleText(t, jvReply).then(function (ok) { if (!ok) jvReply('Bilinmeyen eklenti. <code>@eklentiler</code> yaz.'); });
  }, true);

  /* ---------- Normal AETHRION AI paneli (vizyonAl) için de @komutlar ---------- */
  function vzWrap() {
    var f = w.sendVizyonAlMessage;
    if (typeof f !== 'function' || f.__aeConn) return;
    var g = async function () {
      var input = d.getElementById('vzInput'), t = input && String(input.value || '').trim();
      if (!t || !isConnText(t)) return f.apply(this, arguments);
      var chat = d.getElementById('vzChat'); if (!chat) return f.apply(this, arguments);
      input.value = '';
      function mk(role, label) { var it = d.createElement('div'); it.className = 'vz-msg ' + role; var l = d.createElement('div'); l.className = 'vz-role'; l.textContent = label; var b = d.createElement('div'); b.className = 'vz-message-body'; it.appendChild(l); it.appendChild(b); chat.appendChild(it); chat.scrollTop = chat.scrollHeight; return b; }
      mk('user', 'SEN').textContent = t;
      var bot = mk('bot', 'AETHRION AI · EKLENTİ');
      var ok = await handleText(t, function (html) { bot.innerHTML = html; chat.scrollTop = chat.scrollHeight; });
      if (!ok) bot.textContent = 'Bilinmeyen eklenti. @eklentiler yaz.';
      return true;
    };
    g.__aeConn = true; w.sendVizyonAlMessage = g;
  }
  function dashWrap() {
    var f = w.sendDashboardAI;
    if (typeof f !== 'function' || f.__aeConn) return;
    var g = async function () {
      var input = d.getElementById('dashboardAiInput'), t = input && String(input.value || '').trim();
      if (!t || !isConnText(t)) return f.apply(this, arguments);
      var chat = d.getElementById('dashboardAiMessages'); if (!chat) return f.apply(this, arguments);
      input.value = '';
      function mk(cls, who) { var it = d.createElement('div'); it.className = 'ai-message ' + cls; var r = d.createElement('div'); r.className = 'role'; r.textContent = who; var b = d.createElement('div'); b.className = 'ae-conn-body'; it.appendChild(r); it.appendChild(b); chat.appendChild(it); chat.scrollTop = chat.scrollHeight; return b; }
      mk('user', 'SEN').textContent = t;
      var bot = mk('bot', 'AETHRION AI · EKLENTİ');
      var ok = await handleText(t, function (html) { bot.innerHTML = html; chat.scrollTop = chat.scrollHeight; });
      if (!ok) bot.textContent = 'Bilinmeyen eklenti. @eklentiler yaz.';
      return true;
    };
    g.__aeConn = true; w.sendDashboardAI = g;
  }
  [0, 800, 2500, 6000].forEach(function (t) { w.setTimeout(vzWrap, t); w.setTimeout(dashWrap, t); }); w.setInterval(function () { vzWrap(); dashWrap(); }, 5000);

  (function () { if (d.getElementById('aeCnChatStyle2')) return; var cs = d.createElement('style'); cs.id = 'aeCnChatStyle2'; cs.textContent = '.aecn-chat-card{display:grid;gap:6px;background:#0b1424;border:1px solid #3d86ff66;border-radius:14px;padding:12px 14px;color:#e8f1ff}.aecn-chat-card small{color:#9fb1ca}.aecn-chat-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}.aecn-chat-btn{border:1px solid #27405f;background:#102039;color:#e8f1ff;border-radius:10px;padding:8px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aecn-chat-btn.pri{background:linear-gradient(135deg,#0f9d6b,#17c48a);border:0;color:#fff}'; d.head.appendChild(cs); })();
  w.AethrionConnectors = { catalog: CATALOG, run: run, connected: function (id) { return !!readCred(id); }, render: render, parse: nlIntent, handle: handleText };
})(window, document);
