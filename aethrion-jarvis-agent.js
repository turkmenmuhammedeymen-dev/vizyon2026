/* AETHRION JARVIS — Görev & Ajanda eklentisi (tek JARVIS arayüzü olan Komuta Merkezi'ne takılır).
 * Özellikler: takvim/ajanda + hatırlatıcı (bildirim, .ics dışa aktarma), uygulama/site aç-kapat (yalnızca JARVIS'in açtığı pencereler kapatılabilir),
 * ekranı görme (önizleme yalnızca cihazda; analiz için kare, kullanıcı onayıyla AETHRION AI'ya gider),
 * internetsiz çalışma (yerel model: kullanıcının kendi bilgisayarındaki Ollama; adres yalnızca localhost/127.0.0.1).
 * Sınır: tarayıcı, yerel uygulamaları doğrudan açıp kapatamaz; web sürümlerini yeni sekmede açar. */
(function (w, d) {
  'use strict';
  if (w.__aethrionAgent) return; w.__aethrionAgent = true;
  var EV_KEY = 'aethrion_agent_events', LM_KEY = 'aethrion_agent_local';
  var mem = { ev: [], lm: null };
  function jget(k, f) { try { var v = JSON.parse(w.localStorage.getItem(k)); return v == null ? f : v; } catch (_) { return f; } }
  function jset(k, v) { try { w.localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  function events() { var a = jget(EV_KEY, null); if (!Array.isArray(a)) a = mem.ev; return a.slice(0, 200); }
  function saveEvents(a) { a = a.slice(-200); mem.ev = a; jset(EV_KEY, a); }
  function lm() { var o = jget(LM_KEY, null) || mem.lm || {}; return { on: !!o.on, url: localUrl(o.url) || 'http://localhost:11434', model: String(o.model || 'llama3.2').slice(0, 60) }; }
  function saveLm(o) { mem.lm = o; jset(LM_KEY, o); }
  function localUrl(u) { u = String(u || '').trim().replace(/\/+$/, ''); return /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(u) ? u : ''; }
  function api() { return w.AethrionHud && w.AethrionHud.api; }
  function say(t) { var a = api(); if (a && w.AethrionHud.isOpen()) a.say(t); else toast(t); }
  function toast(t) { try { if (typeof w.showNotification === 'function') { w.showNotification(t, 'info'); return; } } catch (_) {} try { if (w.speechSynthesis && w.SpeechSynthesisUtterance) { var u = new SpeechSynthesisUtterance(String(t).slice(0, 200)); u.lang = 'tr-TR'; w.speechSynthesis.speak(u); } } catch (_) {} }
  function low(t) { return String(t || '').toLocaleLowerCase('tr-TR').replace(/[.!?]+$/, '').trim(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(dt) { return dt.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' ' + pad(dt.getHours()) + ':' + pad(dt.getMinutes()); }

  /* ---------- zaman çözümleme ---------- */
  var DAYS = { 'pazartesi': 1, 'salı': 2, 'çarşamba': 3, 'perşembe': 4, 'cuma': 5, 'cumartesi': 6, 'pazar': 0 };
  function parseWhen(text, now) {
    var t = low(text), m, at = new Date(now.getTime()), rest = t, rel = false;
    if ((m = /(\d{1,4})\s*(saniye|sn|dakika|dk|saat)\s*(?:sonra|içinde)/.exec(t))) {
      var n = Number(m[1]), ms = n * (/^sa/.test(m[2]) ? 3600000 : /^(dak|dk)/.test(m[2]) ? 60000 : 1000); if (ms < 1000 || ms > 30 * 86400000) return null;
      at = new Date(now.getTime() + ms); rel = true; rest = t.replace(m[0], ' ');
    } else {
      var day = null;
      if (/\bbugün\b/.test(t)) { day = 0; rest = rest.replace(/\bbugün\b/, ' '); }
      else if (/\böbür gün\b/.test(t)) { day = 2; rest = rest.replace(/\böbür gün\b/, ' '); }
      else if (/\byarın\b/.test(t)) { day = 1; rest = rest.replace(/\byarın\b/, ' '); }
      else { for (var k in DAYS) { if (new RegExp('\\b' + k + '\\b').test(t)) { var diff = (DAYS[k] - now.getDay() + 7) % 7; day = diff === 0 ? 7 : diff; rest = rest.replace(new RegExp('\\b' + k + '\\b'), ' '); break; } } }
      var hh = null, mm = 0;
      if ((m = /(?:saat\s*)?\b([01]?\d|2[0-3])\s*[:.]\s*([0-5]\d)\b/.exec(rest))) { hh = Number(m[1]); mm = Number(m[2]); rest = rest.replace(m[0], ' '); }
      else if ((m = /saat\s*([01]?\d|2[0-3])\b(?:\s*['’]?\s*(?:de|da|te|ta|buçuk))?/.exec(rest))) { hh = Number(m[1]); mm = /buçuk/.test(m[0]) ? 30 : 0; rest = rest.replace(m[0], ' '); }
      else if ((m = /\b([01]?\d|2[0-3])\s*['’]\s*(?:de|da|te|ta)\b/.exec(rest))) { hh = Number(m[1]); rest = rest.replace(m[0], ' '); }
      if (hh == null && day == null) return null;
      if (/\b(akşam|öğleden sonra)\b/.test(t) && hh != null && hh < 12) hh += 12;
      if (hh == null) { hh = 9; }
      at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (day == null ? 0 : day), hh, mm, 0, 0);
      if (day == null && at.getTime() <= now.getTime()) at = new Date(at.getTime() + 86400000);
    }
    return { at: at, rest: rest };
  }
  function parseCommand(text, now) {
    var t = low(text);
    if (!/(ekle|hatırlat|kaydet|planla|randevu|toplantı|toplanti)/.test(t)) return null;
    if (/(sayaç|zamanlayıcı)/.test(t)) return null;
    var wh = parseWhen(t, now || new Date()); if (!wh) return null;
    var title = wh.rest.replace(/\b(jarvis|lütfen|bana|bir|takvime|ajandaya|takvimime|ekle|kaydet|planla|hatırlat|hatırlatır mısın|hatırlatır|haber ver|için|ile)\b/g, ' ').replace(/['’](?:i|ı|u|ü|yi|yı|yu|yü|a|e)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!title) title = /toplantı/.test(t) ? 'toplantı' : /randevu/.test(t) ? 'randevu' : 'hatırlatma';
    return { title: title.charAt(0).toLocaleUpperCase('tr-TR') + title.slice(1, 120), at: wh.at };
  }

  /* ---------- ajanda ---------- */
  function addEvent(title, at) {
    var a = events(); a.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: String(title).slice(0, 120), at: at.toISOString(), done: false }); a.sort(function (x, y) { return x.at < y.at ? -1 : 1; }); saveEvents(a);
    try { if (w.Notification && w.Notification.permission === 'default') w.Notification.requestPermission(); } catch (_) {}
  }
  function upcoming(from, to) { return events().filter(function (e) { var t = new Date(e.at).getTime(); return !e.done && t >= from && t < to; }); }
  function dayRange(off) { var n = new Date(); var s = new Date(n.getFullYear(), n.getMonth(), n.getDate() + off).getTime(); return [s, s + 86400000]; }
  function readPlan(off, label) {
    var r = dayRange(off), a = upcoming(off === 0 ? Date.now() - 60000 : r[0], r[1]);
    say(a.length ? label + ' ' + a.length + ' kaydın var: ' + a.map(function (e) { var dt = new Date(e.at); return pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + ' ' + e.title; }).join('; ') + '.' : label + ' kayıtlı planın yok.');
  }
  function ics() {
    function z(dt) { return dt.getUTCFullYear() + pad(dt.getUTCMonth() + 1) + pad(dt.getUTCDate()) + 'T' + pad(dt.getUTCHours()) + pad(dt.getUTCMinutes()) + '00Z'; }
    function esc(s) { return String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'); }
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AETHRION//JARVIS//TR', 'CALSCALE:GREGORIAN'];
    events().forEach(function (e) { var s = new Date(e.at), f = new Date(s.getTime() + 3600000); L.push('BEGIN:VEVENT', 'UID:' + e.id + '@aethrion', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(s), 'DTEND:' + z(f), 'SUMMARY:' + esc(e.title), 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.title), 'END:VALARM', 'END:VEVENT'); });
    L.push('END:VCALENDAR'); return L.join('\r\n');
  }
  function download(name, text, type) { var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; d.body.appendChild(a); a.click(); a.remove(); }
  function openAgenda() {
    var A = api(); if (!A) return;
    A.win('agenda', '📅 AJANDA', function (wn) {
      var list = A.h('div'); wn.append(A.h('small', null, 'Kayıtlar yalnızca bu tarayıcıda saklanır; hatırlatma sayfa açıkken çalışır. Telefon/bilgisayar takvimin için .ics dışa aktar.'), list);
      function draw() {
        list.replaceChildren(); var a = events().filter(function (e) { return !e.done; });
        if (!a.length) list.append(A.h('div', null, 'Plan yok. “yarın 15:00 toplantı ekle” de.'));
        a.forEach(function (e) { var row = A.h('div', 'ah-card'); row.style.margin = '8px 0'; row.append(A.h('b', null, e.title), A.h('div', null, fmt(new Date(e.at))), A.btn('Sil', 'ah-b', function () { saveEvents(events().filter(function (x) { return x.id !== e.id; })); draw(); })); list.append(row); });
      }
      var t = d.createElement('input'); t.placeholder = 'Başlık (ör. Toplantı)'; t.maxLength = 120; var dt = d.createElement('input'); dt.type = 'datetime-local';
      wn.append(A.h('label', null, 'Yeni kayıt'), t, dt, A.btn('Ekle', 'ah-b', function () { var v = dt.value ? new Date(dt.value) : null; if (!t.value.trim() || !v || isNaN(v)) { say('Başlık ve geçerli tarih gerekli.'); return; } addEvent(t.value.trim(), v); t.value = ''; draw(); }),
        A.btn('⬇ .ics dışa aktar', 'ah-b', function () { if (!events().length) { say('Dışa aktarılacak kayıt yok.'); return; } download('aethrion-ajanda.ics', ics(), 'text/calendar'); }));
      draw();
    });
  }
  var firing = {};
  function checkDue() {
    var now = Date.now(), a = events(), ch = false;
    a.forEach(function (e) { if (!e.done && new Date(e.at).getTime() <= now && !firing[e.id]) { firing[e.id] = 1; e.done = true; ch = true; var late = now - new Date(e.at).getTime() > 600000; var msg = (late ? 'Kaçırdığın kayıt: ' : 'Hatırlatma: ') + e.title; say(msg); try { if (w.Notification && w.Notification.permission === 'granted') new w.Notification('AETHRION JARVIS', { body: msg }); } catch (_) {} try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {} } });
    if (ch) saveEvents(a);
  }

  /* ---------- uygulama aç / kapat ---------- */
  var APPS = { 'youtube': 'https://www.youtube.com/', 'spotify': 'https://open.spotify.com/', 'müzik': 'https://open.spotify.com/', 'whatsapp': 'https://web.whatsapp.com/', 'gmail': 'https://mail.google.com/', 'mail': 'https://mail.google.com/', 'takvim': 'https://calendar.google.com/', 'drive': 'https://drive.google.com/', 'harita': 'https://maps.google.com/', 'haritalar': 'https://maps.google.com/', 'github': 'https://github.com/', 'word': 'https://www.office.com/launch/word', 'excel': 'https://www.office.com/launch/excel', 'powerpoint': 'https://www.office.com/launch/powerpoint', 'notion': 'https://www.notion.so/', 'netflix': 'https://www.netflix.com/', 'instagram': 'https://www.instagram.com/', 'linkedin': 'https://www.linkedin.com/', 'çeviri': 'https://translate.google.com/', 'google': 'https://www.google.com/' };
  var opened = {};
  function appKey(t) { var ks = Object.keys(APPS).sort(function (a, b) { return b.length - a.length; }); for (var i = 0; i < ks.length; i++) if (t.indexOf(ks[i]) !== -1) return ks[i]; return ''; }
  function openApp(k) {
    var a = opened[k]; if (a && !a.closed) { try { a.focus(); } catch (_) {} say(k + ' zaten açık.'); return; }
    var p = w.open(APPS[k], '_blank'); if (!p) { say('Tarayıcı açılır pencereyi engelledi; izin ver.'); return; } opened[k] = p; say(k + ' açılıyor. Tarayıcı bunu yeni sekmede web sürümüyle açar.');
  }
  function closeApp(k) { var a = opened[k]; if (a && !a.closed) { try { a.close(); } catch (_) {} delete opened[k]; say(k + ' kapatıldı.'); } else say(k + ' için JARVIS’in açtığı bir pencere yok; tarayıcı, kendi açmadığı sekmeleri kapatmama izin vermez.'); }
  function openAppsPanel() {
    var A = api(); if (!A) return;
    A.win('apps', '🧩 AÇ · KAPAT', function (wn) {
      wn.append(A.h('small', null, 'Web sürümlerini yeni sekmede açar. Yalnızca JARVIS’in açtığı sekmeler kapatılabilir.'));
      ['youtube', 'spotify', 'whatsapp', 'gmail', 'takvim', 'drive', 'harita', 'word', 'excel', 'powerpoint', 'notion', 'github'].forEach(function (k) {
        var row = A.h('div'); row.style.cssText = 'display:flex;gap:6px;margin:6px 0;align-items:center'; var n = A.h('span', null, k.toLocaleUpperCase('tr-TR')); n.style.flex = '1';
        row.append(n, A.btn('Aç', 'ah-b', function () { openApp(k); }), A.btn('Kapat', 'ah-b', function () { closeApp(k); })); wn.append(row);
      });
    });
  }

  /* ---------- ekranı görme ---------- */
  function screenPreview() {
    var A = api(); if (!A) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !w.isSecureContext) { say('Bu tarayıcı ekran paylaşımını desteklemiyor (HTTPS ve masaüstü tarayıcı gerekir).'); return; }
    var wn = A.win('screen', '🖥 EKRANIN (görüntü bu cihazda kalır)', function (wn) { wn.append(A.h('small', null, 'Ekran seçimi bekleniyor…')); });
    navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false }).then(function (s) {
      var holder = w.AethrionHud.isOpen() && d.querySelector('.ah-win'); if (!holder || !wn || !wn.isConnected) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
      var v = d.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = s; wn.append(v, A.h('small', null, 'Önizleme yalnızca bu tarayıcıda. Kapatınca paylaşım durur.'));
      s.getVideoTracks()[0].addEventListener('ended', function () { A.closeWin('screen'); });
      say('Ekranını görüyorum; görüntü bu cihazda kalıyor.');
    }).catch(function () { A.closeWin('screen'); say('Ekran paylaşımı seçilmedi.'); });
  }
  function screenAnalyze() {
    var A = api(), b = d.getElementById('aeJvScreen'); if (!A || !b) { say('Ekran analizi şu an yüklenmedi; sayfayı yenile.'); return; }
    if (!w.confirm('Seçeceğin ekranın tek karesi analiz için AETHRION AI’ya (bulut) gönderilir. Devam edilsin mi?')) { say('İptal edildi; hiçbir görüntü gönderilmedi.'); return; }
    var before = A.replyCount(); A.setOrb('thinking'); say('Ekranı inceliyorum…'); b.click();
    A.awaitReply(before, function (t) { A.setOrb('idle'); say(t || 'Ekran analizinden yanıt alamadım.'); });
  }

  /* ---------- internetsiz / yerel model ---------- */
  var chat = [];
  var SYS = 'Sen AETHRION JARVIS adlı Türkçe sesli asistansın. Kısa, net ve doğru yanıt ver; bilmediğini uydurma.';
  /* Site modelleri (Back4App aethrionChat: 28 modelin yarışı) — yarışa katılımcı olarak girer. */
  function siteEntry(text) {
    return { name: 'AETHRION site modelleri', run: function () {
      var P = w.Parse; if (!(P && P.Cloud && P.Cloud.run)) return Promise.reject(new Error('Parse yok'));
      return P.Cloud.run('aethrionChat', { message: String(text).slice(0, 2000), mode: 'agent' }).then(function (r) {
        var t = r && r.success !== false && (r.reply || r.response || r.text); if (!t) throw new Error((r && r.error) || 'site modelleri boş yanıt'); return String(t).trim(); });
    } };
  }
  function ollamaEntry(c0) {
    return { name: 'Ollama (yerel)', run: function (sig) { return fetch(c0.url + '/api/chat', { method: 'POST', credentials: 'omit', signal: sig, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: c0.model, stream: false, messages: [{ role: 'system', content: SYS }].concat(chat) }) }).then(function (r) { if (!r.ok) throw new Error('Ollama HTTP ' + r.status); return r.json(); }).then(function (j) { var t = j && j.message && j.message.content; if (!t) throw new Error('Ollama boş yanıt'); return String(t).trim(); }); } };
  }
  /* Çevrimiçiyken: site modelleri + senin API anahtarların (OpenAI, NVIDIA, Gemini…) + Ollama AYNI ANDA sorulur, ilk yanıt kazanır. */
  function localAsk(text) {
    var B = w.AethrionByok, A = api();
    if (A && B && navigator.onLine) {
      A.setOrb('thinking'); say('Tüm modellere soruyorum; ilk yanıt kazanır…');
      chat.push({ role: 'user', content: String(text).slice(0, 2000) }); chat = chat.slice(-10);
      var ex = [siteEntry(text)], c0 = lm(); if (c0.on) ex.push(ollamaEntry(c0));
      B.ask([{ role: 'system', content: SYS }].concat(chat), ex).then(function (r) { chat.push({ role: 'assistant', content: r.text }); A.setOrb('idle'); say(r.text + '  — ' + r.provider); },
        function () { chat.pop(); if (!localOnly(text)) A.cloud(text); });
      return true;
    }
    return localOnly(text);
  }
  function localOnly(text) {
    var c = lm(), A = api(); if (!A) return false;
    if (!(c.on || !navigator.onLine)) return false;
    A.setOrb('thinking'); say('Yerel modelle yanıtlıyorum…');
    chat.push({ role: 'user', content: String(text).slice(0, 2000) }); chat = chat.slice(-10);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = w.setTimeout(function () { ctl && ctl.abort(); }, 120000);
    fetch(c.url + '/api/chat', { method: 'POST', credentials: 'omit', signal: ctl ? ctl.signal : undefined, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: c.model, stream: false, messages: [{ role: 'system', content: SYS }].concat(chat) }) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { var t = j && j.message && j.message.content; if (!t) throw new Error('boş yanıt'); chat.push({ role: 'assistant', content: t }); w.clearTimeout(tm); A.setOrb('idle'); say(String(t).trim()); })
      .catch(function (e) { w.clearTimeout(tm); chat.pop(); A.setOrb('idle'); if (navigator.onLine) { say('Yerel modele ulaşamadım; bulut asistanına geçiyorum.'); A.cloud(text); } else say('Yerel modele ulaşamadım (' + String(e && e.message || e).slice(0, 60) + '). İnternetsizken yerel model gerekir; “yerel model” de.'); });
    return true;
  }
  function openLocal() {
    var A = api(); if (!A) return;
    A.win('local', '🔌 YEREL MODEL (internetsiz)', function (wn) {
      var c = lm(), on = d.createElement('input'); on.type = 'checkbox'; on.checked = c.on; on.style.width = 'auto';
      var u = d.createElement('input'); u.value = c.url; u.maxLength = 60; var mo = d.createElement('input'); mo.value = c.model; mo.maxLength = 60; var out = A.h('small', null, '');
      function store() { var nu = localUrl(u.value); if (!nu) { out.textContent = 'Adres yalnızca http://localhost veya http://127.0.0.1 olabilir.'; return null; } var o = { on: on.checked, url: nu, model: mo.value.trim() || 'llama3.2' }; saveLm(o); return o; }
      on.addEventListener('change', function () { if (store()) say(on.checked ? 'Yerel model açık: sorular bu bilgisayardaki modele gider.' : 'Yerel model kapalı; internet varken bulut asistanı kullanılır.'); });
      var l1 = A.h('label', null, ''); l1.append(on, d.createTextNode(' Her zaman yerel modeli kullan (internet yokken zaten kullanılır)'));
      wn.append(A.h('small', null, 'Bilgisayarında çalışan ücretsiz, açık kaynaklı Ollama ile internetsiz yanıt. Veriler bilgisayarından çıkmaz. Saat, tarih, sayaç, not, hesap, ajanda gibi komutlar zaten internetsiz çalışır.'), l1, A.h('label', null, 'Ollama adresi'), u, A.h('label', null, 'Model adı'), mo,
        A.btn('Bağlantıyı dene', 'ah-b', function () { var o = store(); if (!o) return; out.textContent = 'Deneniyor…'; fetch(o.url + '/api/tags', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) { var n = (j.models || []).map(function (m) { return m.name; }); out.textContent = n.length ? 'Bağlandı. Yüklü modeller: ' + n.slice(0, 8).join(', ') : 'Bağlandı ama model yok; aşağıdaki “ollama pull” komutunu çalıştır.'; }).catch(function () { out.textContent = 'Ulaşılamadı. Ollama çalışıyor mu? İzin (OLLAMA_ORIGINS) ayarlandı mı?'; }); }), out);
      var g = A.h('div', 'ah-card'); g.style.marginTop = '10px'; g.append(A.h('h4', null, 'KURULUM (bir kez)'));
      [['1. Ollama’yı kur (ollama.com)', ''], ['2. Modeli indir', 'ollama pull llama3.2'], ['3. Bu siteye izin vererek başlat', 'OLLAMA_ORIGINS=' + location.origin + ' ollama serve']].forEach(function (x) { var r = A.h('div', null, x[0]); if (x[1]) { var pre = A.h('code', null, x[1]); pre.style.cssText = 'display:block;margin:4px 0;word-break:break-all'; r.append(pre, A.btn('Kopyala', 'ah-b', function () { try { navigator.clipboard.writeText(x[1]); say('Komut kopyalandı.'); } catch (_) { say('Kopyalanamadı; elle seç.'); } })); } g.append(r); });
      g.append(A.h('small', null, 'Not: Safari, https sayfadan localhost’a bağlanmayı engelleyebilir; Chrome/Edge/Firefox önerilir.')); wn.append(g);
    });
  }

  /* ---------- komutlar ---------- */
  function command(text) {
    var t = low(text), nm = String((api() && api().cfg.name) || 'Jarvis').toLocaleLowerCase('tr-TR'); if (t.indexOf(nm) === 0) t = t.slice(nm.length).replace(/^[ ,]+/, ''); var m;
    var ev = parseCommand(t, new Date());
    if (ev) { addEvent(ev.title, ev.at); say('Ajandaya ekledim: ' + ev.title + ', ' + fmt(ev.at) + '.'); return true; }
    if (/(bugünün planı|bugün ne var|bugünkü plan|bugün planım)/.test(t)) { readPlan(0, 'Bugün'); return true; }
    if (/(yarın ne var|yarının planı|yarınki plan)/.test(t)) { readPlan(1, 'Yarın'); return true; }
    if (/(takvimim|ajandam|takvimi aç|ajandayı aç|planlarım)/.test(t)) { openAgenda(); readPlan(0, 'Bugün'); return true; }
    if (/(takvimi|ajandayı) (temizle|sil)/.test(t)) { if (w.confirm('Tüm ajanda kayıtları silinsin mi?')) { saveEvents([]); say('Ajanda temizlendi.'); } return true; }
    if (/(takvimi|ajandayı).*(dışa aktar|indir)|ics/.test(t)) { if (!events().length) say('Dışa aktarılacak kayıt yok.'); else { download('aethrion-ajanda.ics', ics(), 'text/calendar'); say('Takvim dosyası indirildi.'); } return true; }
    if (/(uygulamalar|açma kapama paneli)/.test(t)) { openAppsPanel(); return true; }
    if ((m = /^(.+?)\s+(?:kapat|kapa)$/.exec(t)) && appKey(m[1])) { closeApp(appKey(m[1])); return true; }
    if ((m = /^(.+?)\s+(?:aç|ac|başlat)$/.exec(t)) && appKey(m[1])) { openApp(appKey(m[1])); return true; }
    if (/ekran(ım)?(ı)? (analiz|incele|oku)|ekranda ne var|ekranıma bak/.test(t)) { screenAnalyze(); return true; }
    if (/ekran(ım)?(ı)? (göster|gör|izle|paylaş)|ekranı gör/.test(t)) { screenPreview(); return true; }
    if (/(yerel model|internetsiz|çevrimdışı|offline)/.test(t)) { openLocal(); return true; }
    if ((m = /^(.+?)\s+çal$/.exec(t)) && !/radyo|müzik$/.test(m[1])) { say(m[1] + ' için YouTube’da arıyorum.'); api().openUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1])); return true; }
    return false;
  }

  function init() {
    if (!w.AethrionHud) return false;
    var H = w.AethrionHud; H.addCommand(command); H.setAssistantHook(localAsk);
    H.addDock('📅 Ajanda', openAgenda); H.addDock('🧩 Aç·Kapat', openAppsPanel); H.addDock('🖥 Ekranı gör', screenPreview); H.addDock('🔍 Ekranı analiz et', screenAnalyze); H.addDock('🔌 Yerel model', openLocal);
    H.onOpen(function (root) { var s = root.querySelector('.ah-state'); if (!s) return; var b = h2('div', 'ah-mk2', navigator.onLine ? 'ÇEVRİMİÇİ' : 'ÇEVRİMDIŞI · YEREL MOD'); b.id = 'ahNet'; s.before(b); function upd() { var x = d.getElementById('ahNet'); if (x) x.textContent = (navigator.onLine ? 'ÇEVRİMİÇİ' : 'ÇEVRİMDIŞI · YEREL MOD') + (lm().on ? ' · YEREL MODEL' : ''); } w.addEventListener('online', upd); w.addEventListener('offline', upd); upd(); });
    return true;
  }
  function h2(t, c, x) { var n = d.createElement(t); n.className = c; n.textContent = x; return n; }
  function start() { if (!init()) { var n = 0, iv = w.setInterval(function () { if (init() || ++n > 100) w.clearInterval(iv); }, 200); } w.setInterval(checkDue, 15000); w.setTimeout(checkDue, 1500); }
  w.AethrionAgent = { parseCommand: parseCommand, parseWhen: parseWhen, localUrl: localUrl, ics: ics, events: events, addEvent: addEvent, command: command, setLocal: function (o) { saveLm(o || {}); } };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
