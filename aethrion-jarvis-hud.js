/* AETHRION JARVIS Komuta Merkezi (HUD): sesli komut, canlı saat/hava/sistem, haber akışı, video ve radyo panelleri, kamera önizleme,
 * cihaz otomasyonu (kullanıcının kendi HTTPS webhook'ları) ve kişiselleştirme (ad, renk, ses). Bilinmeyen komutlar mevcut AETHRION asistanına (LLM) gider.
 * Güvenlik: kullanıcı/uzak metin yalnızca textContent; iframe yalnızca doğrulanmış YouTube kimliğiyle; webhook yalnızca https; sitenin dışına çıkan eylemler açıkça gösterilir.
 * Sınır: tarayıcı, bilgisayardaki yerel uygulamaları (Spotify masaüstü vb.) doğrudan açamaz; web sürümlerini yeni sekmede açar. */
(function (w, d) {
  'use strict';
  if (w.__aethrionHud) return; w.__aethrionHud = true;
  var CFG_KEY = 'aethrion_hud_cfg', DEF = { name: 'Jarvis', color: '#4bdcce', voice: '', rate: 1, wake: false, speak: true, automations: [] };
  var cfg = load(); function load() { try { var o = JSON.parse(w.localStorage.getItem(CFG_KEY) || '{}'); return Object.assign({}, DEF, o, { automations: Array.isArray(o.automations) ? o.automations.slice(0, 20) : [] }); } catch (_) { return Object.assign({}, DEF); } }
  function save() { try { w.localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {} }
  function h(t, c, x) { var n = d.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function btn(l, c, f, t) { var b = h('button', c || 'ah-b', l); b.type = 'button'; if (t) b.title = t; b.addEventListener('click', f); return b; }
  function user() { try { return w.Parse && Parse.User.current(); } catch (_) { return null; } }
  var COLORS = ['#4bdcce', '#84fd7e', '#f75b60', '#f8b658', '#3cc281', '#ffffff'];
  var CSS = '.ah{position:fixed;inset:0;z-index:2147482500;background:radial-gradient(ellipse at 50% 40%,#082622 0,#000d0a 70%);color:#cdf2ed;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;display:grid;grid-template-columns:minmax(220px,1fr) minmax(300px,1.6fr) minmax(240px,1.2fr);grid-template-rows:1fr auto;gap:12px;padding:14px;--c:#4bdcce;overflow:hidden}' +
    '.ah *{box-sizing:border-box}.ah-col{display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0}.ah-card{border:1px solid color-mix(in srgb,var(--c) 45%,transparent);border-radius:10px;background:rgba(1,26,22,.72);padding:10px 12px;box-shadow:0 0 18px color-mix(in srgb,var(--c) 14%,transparent) inset;min-height:0}' +
    '.ah-card h4{margin:0 0 6px;font-size:11px;letter-spacing:.16em;color:var(--c)}.ah-clock{font-size:38px;color:#fff;letter-spacing:.06em}.ah-mid{align-items:center;justify-content:center;gap:10px}.ah-orb{width:min(46vh,100%);aspect-ratio:1;max-width:420px}.ah-orb canvas{width:100%;height:100%;display:block}' +
    '.ah-state{font-size:15px;letter-spacing:.3em;color:var(--c)}.ah-say{min-height:44px;text-align:center;max-width:90%;color:#fff}.ah-row{display:flex;gap:8px;width:100%;max-width:560px}.ah-in{flex:1;background:#001613;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);border-radius:8px;color:#fff;padding:9px 11px;font:inherit}' +
    '.ah-b{background:rgba(12,44,40,.9);border:1px solid color-mix(in srgb,var(--c) 60%,transparent);color:#def8f4;border-radius:8px;padding:8px 11px;cursor:pointer;font:inherit}.ah-b:hover{background:color-mix(in srgb,var(--c) 28%,#001613)}.ah-b.on{background:var(--c);color:#001512}' +
    '.ah-news{overflow:auto;flex:1}.ah-news a{display:block;color:#cdf2ed;text-decoration:none;padding:6px 0;border-bottom:1px solid #004d46}.ah-news a:hover{color:#fff}.ah-news small{color:var(--c);display:block}' +
    '.ah-dock{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.ah-win{position:fixed;z-index:2147482600;right:18px;bottom:76px;width:min(420px,calc(100vw - 36px));border:1px solid var(--c);border-radius:12px;background:#001512;box-shadow:0 12px 50px #050d0c;padding:10px;max-height:70vh;overflow:auto;--c:#4bdcce}.ah-win h4{margin:0 0 8px;color:var(--c);display:flex;justify-content:space-between}' +
    '.ah-win iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:8px}.ah-win video{width:100%;border-radius:8px;background:#050d0c}.ah-sw{width:26px;height:26px;border-radius:50%;border:2px solid #fff3;cursor:pointer;padding:0}.ah-sw.on{outline:2px solid #fff;outline-offset:2px}.ah-win label{display:block;margin:8px 0 3px;color:#89cfc6}.ah-win input,.ah-win select{width:100%;background:#001613;border:1px solid #077369;color:#fff;border-radius:6px;padding:7px;font:inherit}' +
    '@media(max-width:860px){.ah{grid-template-columns:1fr;grid-template-rows:auto;overflow:auto}.ah-orb{width:60vw}}';
  var root = null, st = { listening: false, rec: null, orb: 'idle', raf: 0, level: 0, wins: {}, news: [], lastSay: '' };

  /* ---------- konuşma ---------- */
  function voices() { try { return w.speechSynthesis ? w.speechSynthesis.getVoices() : []; } catch (_) { return []; } }
  function say(text) {
    text = String(text || ''); st.lastSay = text; if (root) { root.querySelector('.ah-say').textContent = text; }
    if (!cfg.speak || !w.speechSynthesis || !w.SpeechSynthesisUtterance) return;
    try {
      w.speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text.slice(0, 600)); u.lang = 'tr-TR'; u.rate = Number(cfg.rate) || 1;
      var v = voices().filter(function (x) { return x.name === cfg.voice; })[0] || voices().filter(function (x) { return /^tr/i.test(x.lang); })[0]; if (v) u.voice = v;
      u.onstart = function () { setOrb('speaking'); }; u.onend = u.onerror = function () { setOrb(st.listening ? 'listening' : 'idle'); }; w.speechSynthesis.speak(u);
    } catch (_) {}
  }
  function setOrb(s) { st.orb = s; if (!root) return; root.querySelector('.ah-state').textContent = ({ idle: 'HAZIR', listening: 'DİNLİYOR', speaking: 'KONUŞUYOR', thinking: 'DÜŞÜNÜYOR' })[s] || 'HAZIR'; }

  /* ---------- pencereler ---------- */
  function win(id, title, build) {
    if (st.wins[id]) { st.wins[id].remove(); delete st.wins[id]; if (id !== 'x') { /* aç/kapa */ return null; } }
    var wn = h('div', 'ah-win'), hd = h('h4'), t = h('span', null, title), x = btn('✕', 'ah-b', function () { closeWin(id); }); hd.append(t, x); wn.append(hd); wn.style.setProperty('--c', cfg.color);
    build(wn); (root || d.body).appendChild(wn); st.wins[id] = wn; return wn;
  }
  function closeWin(id) { var wn = st.wins[id]; if (!wn) return; wn.querySelectorAll('video').forEach(function (v) { try { var s = v.srcObject; s && s.getTracks().forEach(function (k) { k.stop(); }); } catch (_) {} }); wn.querySelectorAll('audio').forEach(function (a) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (_) {} }); wn.remove(); delete st.wins[id]; }
  function forceWin(id, title, build) { if (st.wins[id]) closeWin(id); return win(id, title, build); }

  function ytId(s) { s = String(s || '').trim(); var m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(s) || /^([A-Za-z0-9_-]{11})$/.exec(s); return m ? m[1] : ''; }
  function openVideo(src) {
    var id = ytId(src); if (!id) { say('Geçerli bir YouTube bağlantısı bulamadım.'); return; }
    forceWin('video', '▶ VİDEO', function (wn) { var f = d.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'strict-origin-when-cross-origin'; wn.append(f); }); say('Video açıldı.');
  }
  function openRadio(url) {
    url = String(url || '').trim(); if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) { say('Radyo için https yayın adresi gerekiyor. Ayarlardan veya “radyo <adres>” diyerek verebilirsin.'); return; }
    forceWin('radio', '📻 RADYO', function (wn) { var a = d.createElement('audio'); a.controls = true; a.autoplay = true; a.src = url; a.style.width = '100%'; a.addEventListener('error', function () { say('Radyo yayını açılamadı.'); }); wn.append(a, h('div', null, url.slice(0, 80))); }); say('Radyo açıldı.');
  }
  function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('Bu tarayıcı kamerayı desteklemiyor.'); return; }
    var wn = forceWin('cam', '📷 KAMERA (yalnızca bu cihazda)', function (wn) { wn.append(h('div', null, 'Kamera izni isteniyor…')); });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }).then(function (s) { if (!st.wins.cam) { s.getTracks().forEach(function (k) { k.stop(); }); return; } var v = d.createElement('video'); v.autoplay = true; v.playsInline = true; v.muted = true; v.srcObject = s; wn.append(v, h('small', null, 'Görüntü sunucuya gönderilmez. Asistanla görüntü paylaşmak için asistanın kamera düğmesini kullan.')); wn.removeChild(wn.children[1]); }).catch(function () { say('Kamera izni verilmedi.'); closeWin('cam'); });
  }

  /* ---------- hava, haber, sistem ---------- */
  var WX = { 0: 'açık', 1: 'çoğunlukla açık', 2: 'parçalı bulutlu', 3: 'kapalı', 45: 'sisli', 48: 'sisli', 51: 'çiseleyen yağmur', 61: 'hafif yağmur', 63: 'yağmurlu', 65: 'şiddetli yağmur', 71: 'hafif kar', 73: 'karlı', 75: 'yoğun kar', 80: 'sağanak', 95: 'gök gürültülü fırtına' };
  function wxText(code) { return WX[code] || 'değişken'; }
  function fetchJson(u) { return fetch(u, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function wxAt(lat, lon, label) {
    return fetchJson('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&timezone=auto').then(function (j) {
      var c = j.current; if (!c) throw new Error('veri yok'); var r = { t: Math.round(c.temperature_2m), code: c.weather_code, wind: Math.round(c.wind_speed_10m), hum: c.relative_humidity_2m, label: label || 'Konumun' };
      setWx(r); return r;
    });
  }
  function setWx(r) { if (!root) return; root.querySelector('.ah-wx').textContent = r.t + '° ' + wxText(r.code) + '  ·  rüzgâr ' + r.wind + ' km/sa  ·  nem %' + r.hum; root.querySelector('.ah-wxl').textContent = r.label.toUpperCase(); }
  function weather(city) {
    if (city) { return fetchJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=' + encodeURIComponent(city)).then(function (g) { var p = g.results && g.results[0]; if (!p) throw new Error('şehir yok'); return wxAt(p.latitude, p.longitude, p.name); }).then(function (r) { say(r.label + ' için hava ' + r.t + ' derece, ' + wxText(r.code) + '.'); }).catch(function () { say('Bu şehir için hava durumunu bulamadım.'); }); }
    return new Promise(function (res, rej) { if (!navigator.geolocation) return rej(); navigator.geolocation.getCurrentPosition(function (p) { res(p.coords); }, rej, { timeout: 8000 }); }).then(function (c) { return wxAt(c.latitude.toFixed(2), c.longitude.toFixed(2), 'Konumun'); }).then(function (r) { say('Hava ' + r.t + ' derece, ' + wxText(r.code) + '.'); }).catch(function () { say('Konum izni olmadan hava durumu veremem. “İstanbul hava durumu” gibi bir şehir söyleyebilirsin.'); });
  }
  function news(cat) {
    if (!user()) { say('Haberler için önce giriş yapmalısın.'); return Promise.resolve(); }
    setOrb('thinking');
    return Parse.Cloud.run('aeHudNews', { category: cat || 'genel' }).then(function (r) {
      st.news = r.items || []; renderNews(); setOrb('idle'); var top = st.news.slice(0, 3).map(function (n) { return n.title; });
      say(top.length ? 'İşte güncel başlıklar. ' + top.join('. ') : 'Şu an haber bulamadım.');
    }).catch(function (e) { setOrb('idle'); say('Haberleri alamadım: ' + String(e && e.message || e).slice(0, 80)); });
  }
  function renderNews() {
    if (!root) return; var box = root.querySelector('.ah-news'); box.replaceChildren();
    if (!st.news.length) { box.append(h('div', null, 'Haber için “haberleri getir” de.')); return; }
    st.news.forEach(function (n) { var a = h('a'); a.href = n.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(h('small', null, n.source + (n.at ? ' · ' + new Date(n.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '')), d.createTextNode(n.title)); box.append(a); });
  }
  var fps = 60, lastT = 0;
  function sys() {
    if (!root) return; var o = [], nav = navigator;
    o.push('ÇEKİRDEK  ' + (nav.hardwareConcurrency || '?')); if (nav.deviceMemory) o.push('BELLEK    ' + nav.deviceMemory + ' GB+');
    var c = nav.connection; if (c) o.push('AĞ        ' + (c.effectiveType || '?') + (c.downlink ? ' · ' + c.downlink + ' Mb/sn' : '')); o.push('ÇİZİM     ' + Math.round(fps) + ' fps');
    try { if (performance.memory) o.push('JS YIĞINI ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB'); } catch (_) {} o.push('ÇEVRİMİÇİ ' + (nav.onLine ? 'EVET' : 'HAYIR'));
    root.querySelector('.ah-sys').textContent = o.join('\n');
    if (nav.getBattery) nav.getBattery().then(function (b) { if (root) root.querySelector('.ah-sys').textContent += '\nPİL       %' + Math.round(b.level * 100) + (b.charging ? ' ⚡' : ''); }).catch(function () {});
  }

  /* ---------- komutlar ---------- */
  var SITES = { youtube: 'https://www.youtube.com/', spotify: 'https://open.spotify.com/', whatsapp: 'https://web.whatsapp.com/', gmail: 'https://mail.google.com/', google: 'https://www.google.com/', harita: 'https://maps.google.com/', github: 'https://github.com/', instagram: 'https://www.instagram.com/', linkedin: 'https://www.linkedin.com/', netflix: 'https://www.netflix.com/', x: 'https://x.com/', twitter: 'https://x.com/' };
  function openUrl(u) { var p = w.open(u, '_blank', 'noopener,noreferrer'); if (!p) say('Tarayıcı açılır pencereyi engelledi; izin ver.'); return !!p; }
  function toAssistant(text) {
    var input = d.getElementById('aeJvInput'), form = d.getElementById('aeJvForm'), l = d.querySelector('.ae-jv-launcher');
    if (!input || !form) { say('Asistan şu an yüklenmedi; sayfayı yenileyip tekrar dene.'); return; }
    if (l && l.getAttribute('aria-expanded') !== 'true') l.click();
    input.value = text; try { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); } catch (_) {} say('Asistana ilettim; yanıt asistan panelinde.');
  }
  function run(raw) {
    var text = String(raw || '').trim(); if (!text) return; var low = text.toLocaleLowerCase('tr-TR').replace(/[.!?]+$/, '');
    var nm = String(cfg.name || 'Jarvis').toLocaleLowerCase('tr-TR'); low = low.replace(new RegExp('^(hey |hey,? |merhaba )?' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[ ,]*'), '').trim();
    if (!low) { say('Dinliyorum, efendim.'); return; }
    var m;
    var auto = cfg.automations.filter(function (a) { return a.phrase && low.indexOf(String(a.phrase).toLocaleLowerCase('tr-TR')) !== -1; })[0];
    if (auto) { fire(auto); return; }
    if (/^(sus|sessiz ol|sustur|dur)$/.test(low)) { try { w.speechSynthesis.cancel(); } catch (_) {} setOrb('idle'); return; }
    if (/^(kapat|çık|görüşürüz|hudu kapat)$/.test(low)) { say('Görüşürüz efendim.'); setTimeout(close, 900); return; }
    if (/saat kaç|saat kac/.test(low)) { say('Saat ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '.'); return; }
    if (/(bugün|tarih)/.test(low) && /(tarih|ne|kaç)/.test(low) && !/haber/.test(low)) { say('Bugün ' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.'); return; }
    if ((m = /(.+?)\s+hava( durumu)?/.exec(low)) && !/^(bana|bugün|yarın|bu|şu|şimdi|güncel|dışarıda|bugünkü)\b/.test(m[1])) { weather(m[1].replace(/'?(da|de|nın|nin)$/, '').trim()); return; }
    if (/hava( durumu)?/.test(low)) { weather(''); return; }
    if (/haber/.test(low)) { news(/teknoloji/.test(low) ? 'teknoloji' : /dünya|dunya/.test(low) ? 'dunya' : 'genel'); return; }
    if ((m = /(?:video|youtube|yt)\s*(?:aç|ac|oynat)?\s*(https?:\/\/\S+)/i.exec(text)) || (m = /(https?:\/\/(?:www\.)?(?:youtu\.be|youtube\.com)\S+)/.exec(text))) { openVideo(m[1]); return; }
    if ((m = /radyo(?:yu)?\s*(?:aç|ac)?\s*(https:\/\/\S+)/.exec(text))) { openRadio(m[1]); return; }
    if (/radyo(yu)? (kapat|durdur)/.test(low)) { closeWin('radio'); say('Radyo kapatıldı.'); return; }
    if (/radyo/.test(low)) { openRadio(cfg.radio || ''); return; }
    if (/(kamera|kameramı) (aç|ac|göster)/.test(low)) { openCamera(); return; }
    if (/kamera(yı)? kapat/.test(low)) { closeWin('cam'); return; }
    if ((m = /(?:youtube|yt)'?(?:da|de)\s+(.+?)\s+ara/.exec(low))) { say(m[1] + ' için YouTube’da arıyorum.'); openUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1])); return; }
    if ((m = /(?:google|internet)'?(?:da|de)?\s+(.+?)\s+ara(?:t)?$/.exec(low)) || (m = /^(.+?)\s+(?:diye )?ara(?:t)?$/.exec(low))) { say(m[1] + ' için arıyorum.'); openUrl('https://www.google.com/search?q=' + encodeURIComponent(m[1])); return; }
    if ((m = /^(.+?)\s+(?:aç|ac|başlat)$/.exec(low))) { var key = Object.keys(SITES).filter(function (k) { return m[1].indexOf(k) !== -1; })[0]; if (key) { say(key + ' açılıyor. Tarayıcı bunu yeni sekmede web sürümüyle açar.'); openUrl(SITES[key]); return; } }
    if (/müzik (aç|çal)|şarkı (aç|çal)/.test(low)) { say('Spotify’ı web sürümüyle açıyorum.'); openUrl(SITES.spotify); return; }
    if ((m = /whatsapp(?:tan)?\s+\+?(\d{10,15})\s+(?:numarasına|numaralı kişiye)?\s*(.+)/.exec(low))) { say('WhatsApp mesajını hazırladım; göndermek için kendin onaylarsın.'); openUrl('https://wa.me/' + m[1] + '?text=' + encodeURIComponent(m[2])); return; }
    if (/(ayarlar|kişiselleştir)/.test(low)) { openSettings(); return; }
    if (/(cihaz|otomasyon)/.test(low)) { openAutomations(); return; }
    toAssistant(text);
  }
  function fire(a) {
    var url = String(a.url || ''); if (!/^https:\/\//i.test(url)) { say('Bu otomasyonun adresi https değil.'); return; }
    if (a.confirm !== false && !w.confirm(cfg.name + ': “' + (a.label || a.phrase) + '” cihaz komutu çalıştırılsın mı?\n' + url.replace(/\?.*$/, ''))) return;
    fetch(url, { method: 'POST', mode: 'no-cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ source: 'aethrion-jarvis', phrase: a.phrase, at: new Date().toISOString() }) }).then(function () { say((a.label || a.phrase) + ' komutu gönderildi.'); }).catch(function () { say('Komut gönderilemedi.'); });
  }

  /* ---------- ses tanıma ---------- */
  function toggleMic() {
    if (st.listening) { stopMic(); return; }
    var SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) { say('Bu tarayıcı sesli komutu desteklemiyor; yazarak komut verebilirsin.'); return; }
    var r = new SR(); r.lang = 'tr-TR'; r.continuous = true; r.interimResults = true; st.rec = r; st.listening = true; setOrb('listening'); root.querySelector('.ah-mic').classList.add('on');
    r.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) { var t = e.results[i][0].transcript; if (!e.results[i].isFinal) { root.querySelector('.ah-say').textContent = t; continue; } t = t.trim(); if (!t) continue; if (cfg.wake && t.toLocaleLowerCase('tr-TR').indexOf(String(cfg.name).toLocaleLowerCase('tr-TR')) === -1) continue; root.querySelector('.ah-say').textContent = '“' + t + '”'; run(t); } };
    r.onerror = function (e) { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { say('Mikrofon izni verilmedi.'); stopMic(); } };
    r.onend = function () { if (st.listening) { try { r.start(); } catch (_) { stopMic(); } } };
    try { r.start(); } catch (_) { stopMic(); }
  }
  function stopMic() { st.listening = false; try { st.rec && st.rec.stop(); } catch (_) {} st.rec = null; if (root) { root.querySelector('.ah-mic').classList.remove('on'); } if (st.orb === 'listening') setOrb('idle'); }

  /* ---------- ayarlar / otomasyon ---------- */
  function applyTheme() { if (root) { root.style.setProperty('--c', cfg.color); root.querySelectorAll('.ah-name').forEach(function (n) { n.textContent = String(cfg.name).toUpperCase(); }); } Object.keys(st.wins).forEach(function (k) { st.wins[k].style.setProperty('--c', cfg.color); }); }
  function openSettings() {
    forceWin('set', '⚙ KİŞİSELLEŞTİR', function (wn) {
      var n = d.createElement('input'); n.maxLength = 20; n.value = cfg.name; n.addEventListener('change', function () { cfg.name = n.value.trim().slice(0, 20) || 'Jarvis'; save(); applyTheme(); });
      var cw = h('div'); cw.style.cssText = 'display:flex;gap:8px'; COLORS.forEach(function (c) { var b = h('button', 'ah-sw' + (c === cfg.color ? ' on' : '')); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'Renk ' + c); b.addEventListener('click', function () { cfg.color = c; save(); applyTheme(); cw.querySelectorAll('.ah-sw').forEach(function (x) { x.classList.toggle('on', x === b); }); }); cw.append(b); });
      var sel = d.createElement('select'); sel.append(new Option('Otomatik (Türkçe)', '')); voices().forEach(function (v) { sel.append(new Option(v.name + ' (' + v.lang + ')', v.name)); }); sel.value = cfg.voice; sel.addEventListener('change', function () { cfg.voice = sel.value; save(); });
      var rate = d.createElement('input'); rate.type = 'range'; rate.min = '0.7'; rate.max = '1.4'; rate.step = '0.05'; rate.value = cfg.rate; rate.addEventListener('input', function () { cfg.rate = Number(rate.value); save(); });
      var wake = d.createElement('input'); wake.type = 'checkbox'; wake.checked = cfg.wake; wake.style.width = 'auto'; wake.addEventListener('change', function () { cfg.wake = wake.checked; save(); });
      var sp = d.createElement('input'); sp.type = 'checkbox'; sp.checked = cfg.speak; sp.style.width = 'auto'; sp.addEventListener('change', function () { cfg.speak = sp.checked; save(); });
      var rad = d.createElement('input'); rad.placeholder = 'https://... radyo yayın adresi'; rad.value = cfg.radio || ''; rad.addEventListener('change', function () { cfg.radio = /^https:\/\//i.test(rad.value.trim()) ? rad.value.trim().slice(0, 300) : ''; save(); });
      var L = function (t, el) { wn.append(h('label', null, t), el); };
      L('Asistanın adı (çağrı kelimesi)', n); L('Renk', cw); L('Ses', sel); L('Konuşma hızı', rate);
      var l1 = h('label', null, ''); l1.append(wake, d.createTextNode(' Yalnızca adımı söyleyince komut al')); var l2 = h('label', null, ''); l2.append(sp, d.createTextNode(' Yanıtları sesli oku')); wn.append(l1, l2); L('Favori radyo yayını', rad);
      wn.append(h('small', null, 'Ayarlar yalnızca bu tarayıcıda saklanır.'));
    });
  }
  function openAutomations() {
    forceWin('auto', '🏠 CİHAZ OTOMASYONU', function (wn) {
      wn.append(h('small', null, 'Kendi akıllı ev/otomasyon servisinin (Home Assistant, IFTTT, Tuya, Make vb.) HTTPS webhook adresini bağla. Cümlende ifade geçince komut gönderilir (ör. “kahve” → kahve makinesi). Adresler yalnızca bu tarayıcıda saklanır.'));
      var list = h('div'); wn.append(list);
      function draw() { list.replaceChildren(); cfg.automations.forEach(function (a, i) { var row = h('div', 'ah-card'); row.style.margin = '8px 0'; row.append(h('b', null, (a.label || a.phrase)), h('div', null, 'Cümle: “' + a.phrase + '”'), h('div', null, a.url.replace(/\?.*$/, '').slice(0, 60)), btn('Çalıştır', 'ah-b', function () { fire(a); }), btn('Sil', 'ah-b', function () { cfg.automations.splice(i, 1); save(); draw(); })); list.append(row); }); }
      var p = d.createElement('input'); p.placeholder = 'Tetik ifadesi (ör. kahve)'; p.maxLength = 40; var u = d.createElement('input'); u.placeholder = 'https://webhook adresi'; var lb = d.createElement('input'); lb.placeholder = 'Ad (ör. Kahve makinesini aç)'; lb.maxLength = 40;
      wn.append(h('label', null, 'Yeni komut'), p, u, lb, btn('Ekle', 'ah-b', function () { var ph = p.value.trim(), ur = u.value.trim(); if (!ph || !/^https:\/\/[^\s]+$/i.test(ur)) { say('İfade ve https adresi gerekli.'); return; } if (cfg.automations.length >= 20) { say('En fazla 20 komut.'); return; } cfg.automations.push({ phrase: ph.slice(0, 40), url: ur.slice(0, 400), label: lb.value.trim().slice(0, 40) || ph, confirm: true }); save(); p.value = u.value = lb.value = ''; draw(); }));
      draw();
    });
  }

  /* ---------- çizim ---------- */
  function paint(t) {
    if (!root) return; st.raf = w.requestAnimationFrame(paint); if (lastT) fps = fps * .9 + (1000 / Math.max(1, t - lastT)) * .1; lastT = t;
    var cv = root.querySelector('.ah-orb canvas'), g = cv.getContext('2d'), S = cv.width, c = S / 2, col = cfg.color, lv = st.orb === 'listening' ? 0.5 + 0.5 * Math.sin(t / 180) : st.orb === 'speaking' ? 0.6 + 0.4 * Math.sin(t / 90) : st.orb === 'thinking' ? 0.5 : 0.15 + 0.1 * Math.sin(t / 600);
    g.clearRect(0, 0, S, S); g.lineWidth = 2; g.strokeStyle = col;
    for (var r = 0; r < 4; r++) { g.globalAlpha = .25 + r * .12; g.beginPath(); var rad = c * (.35 + r * .15); var a0 = t / (1500 + r * 700) * (r % 2 ? -1 : 1); g.arc(c, c, rad, a0, a0 + Math.PI * (1.1 + r * .15)); g.stroke(); }
    g.globalAlpha = .9; for (var i = 0; i < 72; i++) { var a = i / 72 * Math.PI * 2, base = c * .62, len = c * (.04 + .12 * lv * (0.5 + 0.5 * Math.sin(i * 1.7 + t / 160))); g.beginPath(); g.moveTo(c + Math.cos(a) * base, c + Math.sin(a) * base); g.lineTo(c + Math.cos(a) * (base + len), c + Math.sin(a) * (base + len)); g.stroke(); }
    var gr = g.createRadialGradient(c, c, 0, c, c, c * (.28 + .06 * lv)); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, col); gr.addColorStop(1, 'transparent'); g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * (.3 + .06 * lv), 0, 7); g.fill();
    var gl = root.querySelector('.ah-globe'), q = gl.getContext('2d'), R = gl.width / 2; q.clearRect(0, 0, gl.width, gl.height); q.strokeStyle = col; q.fillStyle = col; q.globalAlpha = .6; q.lineWidth = 1; q.beginPath(); q.arc(R, R, R - 2, 0, 7); q.stroke();
    var rot = t / 4000; for (var la = -60; la <= 60; la += 30) { q.beginPath(); var y = Math.sin(la * Math.PI / 180) * (R - 3); var rx = Math.cos(la * Math.PI / 180) * (R - 3); q.ellipse(R, R - y, rx, rx * .25, 0, 0, 7); q.stroke(); }
    for (var lo = 0; lo < 6; lo++) { q.beginPath(); q.ellipse(R, R, Math.abs(Math.cos(rot + lo * Math.PI / 6)) * (R - 3), R - 3, 0, 0, 7); q.stroke(); }
    q.globalAlpha = 1; for (var k = 0; k < 40; k++) { var th = k * 2.399 + rot * 2, ph2 = Math.acos(1 - 2 * ((k + .5) / 40)), x = Math.sin(ph2) * Math.cos(th), z = Math.sin(ph2) * Math.sin(th); if (z > 0) { q.fillRect(R + x * (R - 6), R + Math.cos(ph2) * (R - 6), 2, 2); } }
  }
  function tick() { if (!root) return; var n = new Date(); root.querySelector('.ah-clock').textContent = n.toLocaleTimeString('tr-TR'); root.querySelector('.ah-date').textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(); }

  /* ---------- açma / kapama ---------- */
  function open() {
    if (root) return; var s = d.getElementById('aeHudCss'); if (!s) { s = h('style'); s.id = 'aeHudCss'; s.textContent = CSS; d.head.appendChild(s); }
    root = h('div', 'ah'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'JARVIS Komuta Merkezi'); root.style.setProperty('--c', cfg.color);
    var L = h('div', 'ah-col'), M = h('div', 'ah-col ah-mid'), R = h('div', 'ah-col');
    var c1 = h('div', 'ah-card'); c1.append(h('h4', null, '◉ ' + String(cfg.name).toUpperCase() + ' · ZAMAN'), h('div', 'ah-clock'), h('div', 'ah-date')); c1.querySelector('h4').className = 'ah-name-h'; c1.querySelector('h4').innerHTML = ''; var hn = h('span', 'ah-name', String(cfg.name).toUpperCase()); c1.querySelector('h4').append(d.createTextNode('◉ '), hn, d.createTextNode(' · ZAMAN'));
    var c2 = h('div', 'ah-card'); c2.append(h('h4', 'ah-wxl', 'HAVA'), h('div', 'ah-wx', 'Hava için “hava durumu” de.'), btn('↻ Konumumun havası', 'ah-b', function () { weather(''); }));
    var c3 = h('div', 'ah-card'); var sy = h('pre', 'ah-sys'); sy.style.cssText = 'margin:0;white-space:pre-wrap'; c3.append(h('h4', null, 'SİSTEM'), sy);
    var gl = d.createElement('canvas'); gl.className = 'ah-globe'; gl.width = gl.height = 160; gl.style.cssText = 'width:120px;height:120px;align-self:center'; c3.append(gl); L.append(c1, c2, c3);
    var orb = h('div', 'ah-orb'), cv = d.createElement('canvas'); cv.width = cv.height = 520; orb.append(cv); var stt = h('div', 'ah-state', 'HAZIR'), sayEl = h('div', 'ah-say', '“' + cfg.name + ', haberleri getir” veya “İstanbul hava durumu” de.');
    var row = h('div', 'ah-row'), inp = d.createElement('input'); inp.className = 'ah-in'; inp.placeholder = 'Komut yaz ve Enter…'; inp.maxLength = 300; inp.setAttribute('aria-label', 'Komut'); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var v = inp.value; inp.value = ''; run(v); } });
    var mic = btn('🎙', 'ah-b ah-mic', toggleMic, 'Sesli komut'); row.append(inp, mic); M.append(orb, stt, sayEl, row);
    var n1 = h('div', 'ah-card'); n1.style.cssText = 'flex:1;display:flex;flex-direction:column'; n1.append(h('h4', null, 'HABER AKIŞI'), h('div', 'ah-news')); var qa = h('div', 'ah-card'); qa.append(h('h4', null, 'HIZLI KOMUTLAR'));
    ['Haberleri getir', 'Teknoloji haberleri', 'Hava durumu', 'Saat kaç'].forEach(function (t) { var b = btn(t, 'ah-b', function () { run(t); }); b.style.margin = '3px'; qa.append(b); }); R.append(qa, n1);
    var dock = h('div', 'ah-dock'); [['📰 Haber', function () { run('haberleri getir'); }], ['🌤 Hava', function () { weather(''); }], ['▶ Video', function () { var u = w.prompt('YouTube bağlantısı:'); if (u) openVideo(u); }], ['📻 Radyo', function () { openRadio(cfg.radio || w.prompt('https radyo yayın adresi:') || ''); }], ['📷 Kamera', openCamera], ['💬 Asistan', function () { toAssistant('Merhaba ' + cfg.name); }], ['🏠 Cihazlar', openAutomations], ['⚙ Ayarlar', openSettings], ['✕ Kapat', close]].forEach(function (x) { dock.append(btn(x[0], 'ah-b', x[1])); });
    root.append(L, M, R, dock); d.body.appendChild(root); d.documentElement.style.overflow = 'hidden'; d.addEventListener('keydown', esc, true);
    st.raf = w.requestAnimationFrame(paint); st.t1 = w.setInterval(tick, 1000); st.t2 = w.setInterval(sys, 5000); tick(); sys(); renderNews(); setOrb('idle'); inp.focus();
    if (st.news.length === 0 && user()) { /* haber isteğe bağlı */ }
    say('Komuta merkezi hazır, efendim.');
  }
  function esc(e) { if (e.key === 'Escape' && !Object.keys(st.wins).length) close(); else if (e.key === 'Escape') { var k = Object.keys(st.wins).pop(); closeWin(k); e.stopPropagation(); } }
  function close() { if (!root) return; stopMic(); try { w.speechSynthesis && w.speechSynthesis.cancel(); } catch (_) {} Object.keys(st.wins).forEach(closeWin); w.cancelAnimationFrame(st.raf); w.clearInterval(st.t1); w.clearInterval(st.t2); d.removeEventListener('keydown', esc, true); root.remove(); root = null; d.documentElement.style.overflow = ''; }
  w.openAethrionJarvisHud = open; w.AethrionHud = { open: open, close: close, run: function (t) { if (!root) open(); run(t); }, parseYoutube: ytId };
})(window, document);
