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
    '.ah-state{font-size:15px;letter-spacing:.3em;color:var(--c)}.ah-say{max-height:28vh;overflow:auto;white-space:pre-wrap;min-height:44px;text-align:center;max-width:90%;color:#fff}.ah-row{display:flex;gap:8px;width:100%;max-width:560px}.ah-in{flex:1;background:#001613;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);border-radius:8px;color:#fff;padding:9px 11px;font:inherit}' +
    '.ah-b{background:rgba(12,44,40,.9);border:1px solid color-mix(in srgb,var(--c) 60%,transparent);color:#def8f4;border-radius:8px;padding:8px 11px;cursor:pointer;font:inherit}.ah-b:hover{background:color-mix(in srgb,var(--c) 28%,#001613)}.ah-b.on{background:var(--c);color:#001512}' +
    '.ah-news{overflow:auto;flex:1}.ah-news a{display:block;color:#cdf2ed;text-decoration:none;padding:6px 0;border-bottom:1px solid #004d46}.ah-news a:hover{color:#fff}.ah-news small{color:var(--c);display:block}' +
    '.ah-dock{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.ah-win{position:fixed;z-index:2147482600;right:18px;bottom:76px;width:min(420px,calc(100vw - 36px));border:1px solid var(--c);border-radius:12px;background:#001512;box-shadow:0 12px 50px #050d0c;padding:10px;max-height:70vh;overflow:auto;--c:#4bdcce}.ah-win h4{margin:0 0 8px;color:var(--c);display:flex;justify-content:space-between}' +
    '.ah-win iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:8px}.ah-win video{width:100%;border-radius:8px;background:#050d0c}.ah-sw{width:26px;height:26px;border-radius:50%;border:2px solid #fff3;cursor:pointer;padding:0}.ah-sw.on{outline:2px solid #fff;outline-offset:2px}.ah-win label{display:block;margin:8px 0 3px;color:#89cfc6}.ah-win input,.ah-win select{width:100%;background:#001613;border:1px solid #077369;color:#fff;border-radius:6px;padding:7px;font:inherit}' +
    '@media(max-width:860px){.ah{display:flex;flex-direction:column;gap:10px;padding:10px 10px 84px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch}.ah-col{flex:none;min-height:auto}.ah-card{flex:none}.ah-news{flex:none;max-height:34vh}.ah-say{max-height:22vh}.ah-orb{width:min(56vw,240px)}.ah-clock{font-size:30px}' +
    '.ah-dock{position:fixed;left:0;right:0;bottom:0;z-index:2147482550;flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;overflow-y:hidden;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(0,13,10,.97);border-top:1px solid color-mix(in srgb,var(--c) 45%,transparent);-webkit-overflow-scrolling:touch}.ah-dock .ah-b{flex:0 0 auto;white-space:nowrap}' +
    '.ah-win{left:8px;right:8px;width:auto;bottom:64px;max-height:64vh}.ah-row{max-width:100%}}';
  var hooks = { cmds: [], dock: [], open: [], assistant: null };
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
  var CITIES = [[41.0, 29.0], [51.5, -0.1], [40.7, -74.0], [35.7, 139.7], [-33.9, 151.2], [-23.5, -46.6], [30.0, 31.2], [55.7, 37.6], [28.6, 77.2], [39.9, 116.4], [37.8, -122.4], [-1.3, 36.8]];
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
  function tok(t) { return String(t).toLocaleLowerCase('tr-TR').replace(/[^a-z0-9çğıöşüâî ]/g, ' ').split(/\s+/).filter(function (x) { return x.length > 3; }); }
  function jac(a, b) { var A = {}, n = 0, u; a.forEach(function (x) { A[x] = 1; }); u = Object.keys(A).length; b.forEach(function (x) { if (A[x]) { n++; } else { u++; } }); return u ? n / u : 0; }
  function cluster(items) { var cl = []; items.forEach(function (it) { var t = tok(it.title), hit = null; cl.forEach(function (c) { if (!hit && jac(c.t, t) >= 0.34) hit = c; }); if (hit) { if (hit.s.indexOf(it.source) < 0) { hit.s.push(it.source); hit.items.push(it); } } else cl.push({ t: t, s: [it.source], items: [it] }); }); return cl.filter(function (c) { return c.s.length > 1; }).sort(function (a, b) { return b.s.length - a.s.length; }).slice(0, 4); }
  function news(cat) {
    if (!user()) { say('Haberler için önce giriş yapmalısın.'); return Promise.resolve(); }
    setOrb('thinking');
    return Parse.Cloud.run('aeHudNews', { category: cat || 'genel' }).then(function (r) {
      st.news = r.items || []; st.src = r.sources || null; renderNews(); setOrb('idle'); var top = st.news.slice(0, 3).map(function (n) { return n.title; });
      say(top.length ? 'İşte güncel başlıklar. ' + top.join('. ') : 'Şu an haber bulamadım.'); return r;
    }).catch(function (e) { setOrb('idle'); say('Haberleri alamadım: ' + String(e && e.message || e).slice(0, 80)); });
  }
  function renderNews() {
    if (!root) return; var box = root.querySelector('.ah-news'); box.replaceChildren();
    var sc = root.querySelector('.ah-src'); if (sc) sc.textContent = st.src ? 'KAYNAKLAR ' + st.src.reachable + '/' + st.src.total + ' ulaşılabilir' : '';
    if (!st.news.length) { box.append(h('div', null, 'Haber için “haberleri getir” de.')); return; }
    var cl = cluster(st.news);
    if (cl.length) { var cc = h('div', 'ah-cmp'); cc.append(h('small', null, 'KAYNAK KARŞILAŞTIRMASI — aynı konuyu birden çok kaynak veriyor (başlık benzerliğine göre)')); cl.forEach(function (c) { var r = h('div', null, '• ' + c.items[0].title); r.append(h('small', null, c.s.join(' · '))); cc.append(r); }); box.append(cc); }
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
  /* Asistan motoru (sohbet/LLM) gizli çalışır; tek arayüz bu komuta merkezidir. Yanıt HUD'da gösterilir ve sesli okunur. */
  function replyCount() { var l = d.getElementById('aeJvMessages'); return l ? l.querySelectorAll('.ae-jv-assistant').length : 0; }
  function awaitReply(before, done) {
    var l = d.getElementById('aeJvMessages'); if (!l) { done(null); return; } var fin = false, mo = null, tm = 0;
    function end(t) { if (fin) return; fin = true; try { mo && mo.disconnect(); } catch (_) {} w.clearTimeout(tm); done(t); }
    function look() { var a = l.querySelectorAll('.ae-jv-assistant'); if (a.length > before) { var p = a[a.length - 1].querySelector('p'); var t = (p ? p.textContent : a[a.length - 1].textContent) || ''; if (t.trim()) end(t.trim()); } }
    try { mo = new MutationObserver(look); mo.observe(l, { childList: true, subtree: true, characterData: true }); } catch (_) {}
    tm = w.setTimeout(function () { end(null); }, 90000);
  }
  function cloudAssistant(text) {
    var input = d.getElementById('aeJvInput'), form = d.getElementById('aeJvForm');
    if (!input || !form) { say('Asistan şu an yüklenmedi; sayfayı yenileyip tekrar dene.'); setOrb('idle'); return; }
    var before = replyCount(); say('Hemen hallediyorum…'); setOrb('thinking');
    input.value = text; try { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); } catch (_) {}
    awaitReply(before, function (t) { try { w.aethrionStopSpeak && w.aethrionStopSpeak(); } catch (_) {} setOrb('idle'); say(t || 'Yanıt alamadım; bağlantını ve girişini kontrol edip tekrar dene.'); });
  }
  function toAssistant(text) { if (hooks.assistant && hooks.assistant(text)) return; cloudAssistant(text); }
  function runBase(raw) {
    var text = String(raw || '').trim(); if (!text) return; var low = text.toLocaleLowerCase('tr-TR').replace(/[.!?]+$/, '');
    var nm = String(cfg.name || 'Jarvis').toLocaleLowerCase('tr-TR'); low = low.replace(new RegExp('^(hey |hey,? |merhaba )?' + nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[ ,]*'), '').trim();
    if (!low) { say('Buyur, dinliyorum.'); setOrb('listening'); w.setTimeout(function () { if (st.orb === 'listening' && !st.listening) setOrb('idle'); }, 4000); return; }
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
  function openSettingsBase() {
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
    q.globalAlpha = 1; CITIES.forEach(function (c) { var th = (c[1] + 90) * Math.PI / 180 - rot * 2, la2 = c[0] * Math.PI / 180, x = Math.cos(la2) * Math.cos(th), z = Math.cos(la2) * Math.sin(th), y = Math.sin(la2); if (z > 0) { q.fillRect(R + x * (R - 6) - 1.5, R - y * (R - 6) - 1.5, 3, 3); } });
  }
  function tick() { if (!root) return; var n = new Date(); root.querySelector('.ah-clock').textContent = n.toLocaleTimeString('tr-TR'); root.querySelector('.ah-date').textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(); }

  /* ---------- açma / kapama ---------- */
  function openBase() {
    if (root) return; var s = d.getElementById('aeHudCss'); if (!s) { s = h('style'); s.id = 'aeHudCss'; s.textContent = CSS; d.head.appendChild(s); }
    root = h('div', 'ah'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'JARVIS · MARK II'); root.style.setProperty('--c', cfg.color);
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

  /* ================= MARK II uzantıları ================= */
  var NOTE_KEY = 'aethrion_hud_notes', timers = [];
  var memNotes = [];
  function notes() { try { var a = JSON.parse(w.localStorage.getItem(NOTE_KEY) || '[]'); return Array.isArray(a) ? a.slice(0, 50) : []; } catch (_) { return memNotes.slice(); } }
  function saveNotes(a) { memNotes = a.slice(-50); try { w.localStorage.setItem(NOTE_KEY, JSON.stringify(a.slice(-50))); } catch (_) {} }
  /* güvenli aritmetik: eval yok; yalnızca sayı + - * / ( ) */
  function calc(src) {
    var t = String(src).replace(/,/g, '.').replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/\s+/g, ''); if (!/^[0-9.+\-*/()]+$/.test(t) || t.length > 80) return null; var i = 0;
    function num() { var m = /^\d*\.?\d+/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function atom() { if (t[i] === '(') { i++; var v = expr(); if (t[i] !== ')') throw 0; i++; return v; } if (t[i] === '-') { i++; return -atom(); } return num(); }
    function term() { var v = atom(); while (t[i] === '*' || t[i] === '/') { var o = t[i++], r = atom(); v = o === '*' ? v * r : v / r; } return v; }
    function expr() { var v = term(); while (t[i] === '+' || t[i] === '-') { var o = t[i++], r = term(); v = o === '+' ? v + r : v - r; } return v; }
    try { var v = expr(); if (i !== t.length || !isFinite(v)) return null; return v; } catch (_) { return null; }
  }
  function setTimer(n, unit) {
    var ms = n * (/^sa/.test(unit) ? 3600000 : /^dak/.test(unit) ? 60000 : 1000); if (!(ms >= 1000) || ms > 86400000) { say('Sayaç 1 saniye ile 24 saat arasında olmalı.'); return; }
    if (timers.length >= 10) { say('En fazla 10 sayaç kurabilirim.'); return; }
    var id = w.setTimeout(function () { timers = timers.filter(function (x) { return x !== id; }); say('Sayaç doldu, efendim: ' + n + ' ' + unit + '.'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {} }, ms); timers.push(id); say(n + ' ' + unit + ' için sayaç kuruldu. Sekme açık kaldığı sürece çalışır.');
  }
  function markets() {
    if (!user()) { say('Piyasa verisi için önce giriş yapmalısın.'); return Promise.resolve(null); }
    return Parse.Cloud.run('aeHudMarkets', {}).then(function (r) { st.mkt = r; renderMkt(); return r; }).catch(function (e) { say('Piyasa verisini alamadım: ' + String(e && e.message || e).slice(0, 80)); return null; });
  }
  function renderMkt() {
    if (!root) return; var b = root.querySelector('.ah-mkt'); if (!b) return; b.replaceChildren(); var r = st.mkt; if (!r) { b.append(h('div', null, 'Piyasa için “döviz” de.')); return; }
    r.rows.forEach(function (x) { var row = h('div', 'ah-fx'); var ch = x.changePct == null ? '' : (x.changePct >= 0 ? '▲ ' : '▼ ') + Math.abs(x.changePct).toFixed(2) + '%'; var c = h('span', x.changePct == null ? '' : x.changePct >= 0 ? 'up' : 'dn', ch); row.append(h('b', null, x.code + '/TRY'), h('span', null, x.rate.toFixed(4)), c); b.append(row); });
    b.append(h('small', null, 'PİYASA · TCMB · ' + r.date));
  }
  function dailyBrief() {
    say('Günün özetini hazırlıyorum.'); setOrb('thinking');
    Promise.allSettled([weather(''), markets(), news('genel')]).then(function (rs) {
      var parts = [], wx = rs[0].value, mk = rs[1].value, nw = rs[2].value;
      if (wx) parts.push('Hava ' + wx.t + ' derece, ' + wxText(wx.code) + '.'); if (mk && mk.rows) parts.push(mk.rows.map(function (x) { return x.code + ' ' + x.rate.toFixed(2) + ' lira'; }).join(', ') + '.');
      if (nw && nw.items && nw.items.length) parts.push('Başlıklar: ' + nw.items.slice(0, 3).map(function (n) { return n.title; }).join('. ') + '.');
      setOrb('idle'); say(parts.length ? parts.join(' ') : 'Özet için veri alamadım; konum izni, giriş ve bağlantını kontrol et.');
    });
  }
  function snap() {
    function grab(v) { try { var c = d.createElement('canvas'); c.width = v.videoWidth || 640; c.height = v.videoHeight || 480; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(function (b) { if (!b) { say('Fotoğraf alınamadı.'); return; } var a = d.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'aethrion-foto-' + Date.now() + '.png'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); say('Fotoğraf çekildi ve cihazına indirildi; sunucuya gönderilmedi.'); }, 'image/png'); } catch (_) { say('Fotoğraf alınamadı.'); } }
    function cur() { var wn = st.wins.cam, v = wn && wn.querySelector('video'); return v && v.readyState >= 2 ? v : null; }
    var v = cur(); if (v) { grab(v); return; } openCamera(); var n = 0, iv = w.setInterval(function () { var x = cur(); if (x) { w.clearInterval(iv); w.setTimeout(function () { grab(x); }, 600); } else if (++n > 25) { w.clearInterval(iv); say('Kamera açılamadı.'); } }, 400);
  }
  /* el sallama: kare farkı hareket algılama (el tanıma DEĞİL; dürüst etiket) */
  function motion() {
    if (st.wins.motion) { closeWin('motion'); say('Hareket algılama kapatıldı.'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('Bu tarayıcı kamerayı desteklemiyor.'); return; }
    var wn = forceWin('motion', '✋ HAREKET ALGILAMA (kamera cihazda kalır)', function (wn) { wn.append(h('small', null, 'Kameranın önünde elini sağa-sola salla; ardışık yön değişimi algılanınca video/radyo duraklar. Bu, kare farkına dayalı hareket algılamadır; el tanıma değildir.')); });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320 }, audio: false }).then(function (s) {
      if (!st.wins.motion) { s.getTracks().forEach(function (k) { k.stop(); }); return; } var v = d.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = s; v.style.cssText = 'width:100%;border-radius:8px;transform:scaleX(-1)'; wn.append(v);
      var c = d.createElement('canvas'); c.width = 64; c.height = 48; var g = c.getContext('2d', { willReadFrequently: true }), prev = null, xs = [], last = 0;
      var iv = w.setInterval(function () { if (!st.wins.motion) { w.clearInterval(iv); return; } if (v.readyState < 2) return; g.drawImage(v, 0, 0, 64, 48); var im = g.getImageData(0, 0, 64, 48).data, sx = 0, sw = 0;
        if (prev) { for (var y = 0; y < 48; y++) for (var x = 0; x < 64; x++) { var k = (y * 64 + x) * 4, df = Math.abs(im[k] - prev[k]) + Math.abs(im[k + 1] - prev[k + 1]); if (df > 70) { sx += x; sw++; } } }
        prev = new Uint8ClampedArray(im); var now = Date.now(); if (sw > 60) { xs.push({ x: sx / sw, t: now }); } xs = xs.filter(function (p) { return now - p.t < 1800; });
        var ch = 0, dir = 0; for (var i = 1; i < xs.length; i++) { var dd = xs[i].x - xs[i - 1].x; if (Math.abs(dd) > 2) { var nd = dd > 0 ? 1 : -1; if (dir && nd !== dir) ch++; dir = nd; } }
        if (ch >= 3 && now - last > 3000) { last = now; xs = []; var m = d.querySelector('.ah-win audio'); if (m) { m.paused ? m.play() : m.pause(); } say('El hareketi algılandı' + (m ? '; radyo durum değiştirdi.' : '.')); if (st.wins.video) closeWin('video'); }
      }, 120);
    }).catch(function () { closeWin('motion'); say('Kamera izni verilmedi.'); });
  }
  var LOFI = 'jfKfPfyJRdk';
  function setTheme(want) { var cur = d.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; if (cur !== want && typeof w.toggleTheme === 'function') w.toggleTheme(); say(want === 'dark' ? 'Gece teması açıldı.' : 'Gün teması açıldı.'); }
  function ext(text) {
    var low = text.toLocaleLowerCase('tr-TR').replace(/[.!?]+$/, ''), nm = String(cfg.name || 'Jarvis').toLocaleLowerCase('tr-TR'); if (low.indexOf(nm) === 0) low = low.slice(nm.length).replace(/^[ ,]+/, ''); var m;
    if (/(günün özeti|gün özeti|bir günün özeti|günlük özet)/.test(low)) { dailyBrief(); return true; }
    if (/(döviz|dolar|euro|sterlin|piyasa|kurlar)\b/.test(low) && !/haber/.test(low)) { markets().then(function (r) { if (r) say(r.rows.map(function (x) { return x.code + ' ' + x.rate.toFixed(2) + (x.changePct == null ? '' : (x.changePct >= 0 ? ' yüzde ' + x.changePct + ' artışta' : ' yüzde ' + Math.abs(x.changePct) + ' düşüşte')); }).join('. ') + '. Kaynak TCMB.'); }); return true; }
    if (/(tüm|hepsi|bütün).*haber|haber.*(tüm kaynak|hepsi)/.test(low)) { news('hepsi'); return true; }
    if (/(çalışma müziği|lofi|lo-fi|odaklanma müziği)/.test(low)) { openVideo(LOFI); say('Çalışma müziği açıldı: lofi yayını.'); return true; }
    if ((m = /^(.+?)\s+(?:fragmanını|fragmanı)\s*(?:aç|ac|izle)?$/.exec(low))) { say(m[1] + ' fragmanı için YouTube’da arıyorum.'); openUrl('https://www.youtube.com/results?search_query=' + encodeURIComponent(m[1] + ' fragman')); return true; }
    if ((m = /(\d{1,4})\s*(saniye|dakika|dk|saat)\s*(?:için\s*)?(?:sayaç|zamanlayıcı|alarm)/.exec(low)) || (m = /(?:sayaç|zamanlayıcı)\s*(?:kur)?\s*(\d{1,4})\s*(saniye|dakika|dk|saat)/.exec(low))) { setTimer(Number(m[1]), m[2] === 'dk' ? 'dakika' : m[2]); return true; }
    if ((m = /^not al[: ]+(.+)$/.exec(text.toLocaleLowerCase('tr-TR').replace(new RegExp('^' + nm + '[ ,]+'), '')))) { var a = notes(); a.push({ t: m[1].slice(0, 300), at: new Date().toISOString() }); saveNotes(a); say('Not alındı: ' + m[1].slice(0, 80)); return true; }
    if (/notlarım|notları (oku|göster)/.test(low)) { var n = notes(); say(n.length ? 'Notların: ' + n.slice(-5).map(function (x, i) { return (i + 1) + ', ' + x.t; }).join('. ') : 'Kayıtlı notun yok.'); return true; }
    if (/notları sil/.test(low)) { saveNotes([]); say('Notların silindi.'); return true; }
    if ((m = /^(?:hesapla\s+)?([0-9.,+\-*/()x×÷ ]{3,})\s*(?:kaç|kaçtır|eşittir)?$/.exec(low)) && /[0-9]\s*[+\-*/x×÷]\s*[0-9(]/.test(m[1])) { var v = calc(m[1]); if (v != null) { say(m[1].trim() + ' = ' + (Math.round(v * 1e6) / 1e6)); return true; } }
    if (/fotoğraf(ı)? çek|foto çek|selfie/.test(low)) { snap(); return true; }
    if (/el (salla|hareket)|hareket algıla/.test(low)) { motion(); return true; }
    if (/kamera ile konuş/.test(low)) { openCamera(); if (!st.listening) toggleMic(); return true; }
    if (/(durdur|duraklat)/.test(low) && !/radyo|sayaç/.test(low)) { var au = d.querySelector('.ah-win audio'); if (au) au.pause(); if (st.wins.video) closeWin('video'); try { w.speechSynthesis.cancel(); } catch (_) {} say('Durdurdum.'); return true; }
    if (/(atla|ileri)$/.test(low)) { if (st.wins.video) { openVideo(LOFI); say('Lofi yayınına geçtim.'); } else say('Atlanacak bir oynatma yok.'); return true; }
    if (/(koyu|gece) tema|karanlık mod/.test(low)) { setTheme('dark'); return true; }
    if (/(açık|gün) tema|aydınlık mod/.test(low)) { setTheme('light'); return true; }
    return false;
  }
  function run(raw) { var t = String(raw || '').trim(); if (!t) return; var ok = false; for (var i = 0; i < hooks.cmds.length && !ok; i++) { try { ok = !!hooks.cmds[i](t); } catch (_) { ok = false; } } if (!ok) { try { ok = ext(t); } catch (e) { ok = false; } } if (!ok) runBase(t); }
  var PERSONAS = [['MARK II', '#4bdcce'], ['Kızıl', '#f75b60'], ['Altın', '#f8b658'], ['Zümrüt', '#3cc281'], ['Beyaz', '#ffffff']];
  function openSettings() {
    openSettingsBase(); var wn = st.wins.set; if (!wn) return; var row = h('div'); row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';
    wn.append(h('label', null, 'Hazır görünümler (genel adlar)')); PERSONAS.forEach(function (p) { row.append(btn(p[0], 'ah-b', function () { cfg.color = p[1]; if (p[0] !== 'MARK II') cfg.name = cfg.name || 'Jarvis'; save(); applyTheme(); })); }); wn.append(row);
  }
  function openExtras() {
    if (!root) return; var L = root.querySelector('.ah-col'), c = h('div', 'ah-card'); c.append(h('h4', null, '◈ PİYASA'), h('div', 'ah-mkt', 'Piyasa için “döviz” de.')); L.insertBefore(c, L.children[2] || null);
    var hd = root.querySelector('.ah-state'); if (hd) hd.before(h('div', 'ah-mk2', 'JARVIS · MARK II'));
    var nw = root.querySelector('.ah-news'); if (nw) nw.parentNode.insertBefore(h('small', 'ah-src', ''), nw);
    var dock = root.querySelector('.ah-dock'), cl = dock.lastChild;
    [['📸 Fotoğraf', snap], ['✋ El', motion], ['💱 Piyasa', function () { run('döviz'); }], ['🎧 Müzik', function () { run('çalışma müziği aç'); }], ['📋 Özet', dailyBrief], ['⏹ Durdur', function () { run('durdur'); }], ['🎙 Kamera ile konuş', function () { run('kamera ile konuş'); }], ['🌓 Tema', function () { setTheme(d.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }]].forEach(function (x) { dock.insertBefore(btn(x[0], 'ah-b', x[1]), cl); });
    hooks.dock.forEach(function (x) { dock.insertBefore(btn(x[0], 'ah-b', x[1]), cl); }); hooks.open.forEach(function (f) { try { f(root); } catch (_) {} });
    if (user()) markets();
    var s = d.getElementById('aeHudCss2'); if (!s) { s = h('style'); s.id = 'aeHudCss2'; s.textContent = '.ah-mk2{font-size:11px;letter-spacing:.35em;color:var(--c);opacity:.85}.ah-fx{display:flex;gap:10px;justify-content:space-between;padding:3px 0;border-bottom:1px solid #004d46}.ah-fx .up{color:#84fd7e}.ah-fx .dn{color:#f75b60}.ah-src{display:block;color:var(--c);letter-spacing:.12em;margin-bottom:6px}.ah-cmp{border:1px dashed var(--c);border-radius:8px;padding:6px 8px;margin-bottom:8px}.ah-cmp div{padding:4px 0}.ah-cmp small{display:block;color:var(--c)}@media(max-width:860px){.ah-mic{width:84px;height:84px;border-radius:50%;font-size:30px}@media(min-width:861px){.ah-dock{position:sticky;bottom:0;background:#000d0a;padding:8px}}}'; d.head.appendChild(s); }
  }
  function open() { openBase(); openExtras(); }
  w.openAethrionJarvisHud = open; w.AethrionHud = { isOpen: function () { return !!root; }, api: { say: say, h: h, btn: btn, win: forceWin, closeWin: closeWin, cfg: cfg, save: save, setOrb: setOrb, openUrl: openUrl, cloud: cloudAssistant, awaitReply: awaitReply, replyCount: replyCount, run: function (t) { run(t); } }, addCommand: function (f) { hooks.cmds.push(f); }, addDock: function (l, f) { hooks.dock.push([l, f]); }, onOpen: function (f) { hooks.open.push(f); }, setAssistantHook: function (f) { hooks.assistant = f; }, open: open, close: close, run: function (t) { if (!root) open(); run(t); }, parseYoutube: ytId, calc: calc };
})(window, document);
