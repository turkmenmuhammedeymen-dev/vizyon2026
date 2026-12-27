/* AETHRION Masaüstü paneli v2 — cihaz bağlama (kod / QR), komut & görev gönderme, canlı akış, geçmiş. */
(function (w, d) {
  'use strict';
  if (w.__aethrionDesk) return; w.__aethrionDesk = true;
  var P = null, timer = null, state = { dev: '', since: '', events: [], devices: [] }, stream = null, scanning = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function run(fn, p) { if (!w.Parse || !w.Parse.Cloud) return Promise.reject(new Error('Bağlantı hazır değil.')); return w.Parse.Cloud.run(fn, p || {}); }
  function normCode(raw) {
    var t = String(raw || '').toUpperCase(), m = t.match(/[?&]DESK=([A-Z0-9-]{8,9})/); if (m) t = m[1];
    t = t.replace(/[^A-Z0-9]/g, ''); return t.length === 8 ? t : '';
  }
  function css() {
    if (d.getElementById('aeDeskCss')) return;
    var s = d.createElement('style'); s.id = 'aeDeskCss';
    s.textContent = '.aeds{max-width:980px;margin:0 auto;color:#e2f5f1;font:500 14px/1.55 Inter,system-ui,sans-serif}.aeds h2{font-size:16px;margin:0 0 8px;color:#70e4d7}.aeds p{color:#94b8b1;margin:4px 0}' +
      '.aeds .c{background:#021914;border:1px solid #88c7bc2b;border-radius:14px;padding:16px;margin-bottom:14px}.aeds .c.w{border-color:#e2be5b66;background:#2a2410}.aeds .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}' +
      '.aeds button,.aeds a.b{display:inline-block;margin:6px 6px 0 0;padding:10px 14px;border-radius:10px;border:0;cursor:pointer;background:linear-gradient(135deg,#007f6e,#00a28e);color:#fff;font:800 13px Inter,system-ui,sans-serif;text-decoration:none}' +
      '.aeds button.s{background:#11312b}.aeds button.r{background:#a33d3f}.aeds button:disabled{opacity:.5;cursor:default}.aeds input,.aeds textarea,.aeds select{width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border-radius:10px;border:1px solid #88c7bc40;background:#001411;color:#e2f5f1;font:inherit}' +
      '.aeds .dev{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #88c7bc1a}.aeds .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#7ca096;margin-right:6px}.aeds .dot.on{background:#2bc295}' +
      '.aeds .feed{max-height:340px;overflow:auto;background:#001411;border-radius:10px;padding:10px;font:12.5px/1.5 ui-monospace,Menlo,monospace}.aeds .feed div{padding:2px 0;border-bottom:1px solid #ffffff0d;word-break:break-word}' +
      '.aeds .t-err{color:#fa908e}.aeds .t-ok{color:#62e1b3}.aeds .t-ask{color:#e2be5b}.aeds .t-user,.aeds .t-task{color:#70e4d7}.aeds video{width:100%;max-height:260px;border-radius:10px;background:#050d0c;margin-top:8px}.aeds ul{padding-left:18px;color:#94b8b1;margin:6px 0}.aeds code{background:#ffffff12;border-radius:6px;padding:1px 6px;color:#caf5ef}';
    d.head.appendChild(s);
  }
  function stopCam() { scanning = false; if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
  function approve(code, root, note) {
    var c = normCode(code); if (!c) return note('Kod 8 karakter olmalı.', 'warning');
    run('aethrionDeskLinkInfo', { code: c }).then(function (i) {
      if (!w.confirm('“' + (i.label || 'Masaüstü') + '” (' + (i.platform || '') + ') cihazı hesabına bağlansın mı?\nBu cihaz, senin izninle komut ve ekran görevleri alabilir.')) return;
      return run('aethrionDeskLinkApprove', { code: c }).then(function () { note('✅ Cihaz bağlandı.', 'success'); load(root); });
    }).catch(function (e) { note(e && e.message || 'Bağlanamadı', 'error'); });
  }
  function startScan(root, note) {
    var box = root.querySelector('#aedsCam'); if (!box) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return note('Bu tarayıcı kamerayı desteklemiyor; kodu elle yaz.', 'warning');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      stream = s; scanning = true; box.innerHTML = '<video playsinline muted></video><p>QR kodu kameraya göster…</p><button class="s" data-a="camstop">Kamerayı kapat</button>';
      var v = box.querySelector('video'); v.srcObject = s; v.play();
      var det = w.BarcodeDetector ? new w.BarcodeDetector({ formats: ['qr_code'] }) : null;
      var cv = d.createElement('canvas'), cx = cv.getContext('2d'), jsq = null;
      function loadJsQr(cb) {
        if (w.jsQR) return cb(w.jsQR); var sc = d.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = function () { cb(w.jsQR); }; sc.onerror = function () { cb(null); }; d.head.appendChild(sc);
      }
      function done(text) { var c = normCode(text); if (!c) return false; stopCam(); box.innerHTML = ''; approve(c, root, note); return true; }
      function tick() {
        if (!scanning) return;
        if (v.readyState >= 2) {
          if (det) { det.detect(v).then(function (r) { if (r && r[0] && done(r[0].rawValue)) return; w.setTimeout(tick, 250); }).catch(function () { w.setTimeout(tick, 400); }); return; }
          if (jsq) { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); var im = cx.getImageData(0, 0, cv.width, cv.height), r = jsq(im.data, im.width, im.height); if (r && done(r.data)) return; }
        }
        w.setTimeout(tick, 250);
      }
      if (det) tick(); else loadJsQr(function (f) { if (!f) { stopCam(); box.innerHTML = ''; return note('QR okuyucu yüklenemedi; kodu elle yaz.', 'warning'); } jsq = f; tick(); });
    }).catch(function () { note('Kamera izni verilmedi. İzin vermeden QR okunamaz; kodu elle yazabilirsin.', 'warning'); });
  }
  function feedHtml() {
    var evs = state.events.filter(function (e) { return !state.dev || e.deviceId === state.dev; }).slice(-80);
    if (!evs.length) return '<div>Henüz hareket yok. Ajan çalışınca burada canlı görünür.</div>';
    return evs.map(function (e) { var t = e.at ? new Date(e.at).toLocaleTimeString('tr-TR') : ''; return '<div class="t-' + esc(e.type) + '">' + esc(t) + ' · ' + esc(e.text) + '</div>'; }).join('');
  }
  function paint(root) {
    var list = root.querySelector('#aedsDevs'), sel = root.querySelector('#aedsSel'), feed = root.querySelector('#aedsFeed');
    if (list) list.innerHTML = state.devices.length ? state.devices.map(function (x) {
      return '<div class="dev"><span><span class="dot' + (x.online ? ' on' : '') + '"></span><b>' + esc(x.label) + '</b> · ' + esc(x.platform) + ' · ' + (x.online ? 'çevrimiçi' : 'çevrimdışı') + (x.state ? ' · ' + esc(x.state) : '') + '</span><button class="r" data-a="revoke" data-id="' + esc(x.id) + '">Kaldır</button></div>';
    }).join('') : '<p>Henüz bağlı cihaz yok. Aşağıdaki adımlarla ilk cihazını bağla.</p>';
    if (sel) { var cur = state.dev || (state.devices[0] && state.devices[0].id) || ''; state.dev = cur; sel.innerHTML = state.devices.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(x.label) + (x.online ? ' ●' : ' ○') + '</option>'; }).join(''); }
    if (feed) { var atEnd = feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 30; feed.innerHTML = feedHtml(); if (atEnd) feed.scrollTop = feed.scrollHeight; }
  }
  function poll(root) {
    if (!root.isConnected) { stop(); return; }
    run('aethrionDeskFeed', { limit: 80 }).then(function (r) { state.devices = r.devices || []; state.events = r.events || []; paint(root); }).catch(function () { });
  }
  function stop() { if (timer) { w.clearInterval(timer); timer = null; } stopCam(); }
  function load(root) { poll(root); if (!timer) timer = w.setInterval(function () { poll(root); }, 4000); }
  function send(root, kind, note) {
    var ta = root.querySelector('#aedsText'), text = ta ? ta.value.trim() : ''; if (!state.dev) return note('Önce bir cihaz bağla.', 'warning');
    if (kind !== 'stop' && !text) return note('Bir komut veya görev yaz.', 'warning');
    run('aethrionDeskSend', { deviceId: state.dev, kind: kind, text: text }).then(function (r) {
      note(r.online ? 'Gönderildi; bilgisayarda onay bekliyor.' : 'Gönderildi ama ajan çevrimdışı görünüyor; açılınca alır.', r.online ? 'success' : 'warning');
      if (kind !== 'stop' && ta) ta.value = ''; poll(root);
    }).catch(function (e) { note(e && e.message || 'Gönderilemedi', 'error'); });
  }
  function voice(root, note) {
    var SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) return note('Bu tarayıcı sesli komutu desteklemiyor.', 'warning');
    var r = new SR(); r.lang = 'tr-TR'; r.interimResults = false;
    r.onresult = function (e) { var ta = root.querySelector('#aedsText'); if (ta) ta.value = (ta.value ? ta.value + ' ' : '') + e.results[0][0].transcript; };
    r.onerror = function () { note('Ses alınamadı (mikrofon izni gerekli).', 'warning'); }; r.start(); note('Dinleniyor…', 'info');
  }
  /* İndirme seçenekleri: Windows (sürüm/bit seçmeli) · Mac · Linux · Pardus. Cihaz algılanır; önerilen seçenek işaretlenir. */
  var WIN = [['Windows', 'Windows 10 / 11 — 64 bit'], ['Windows32', 'Windows 10 — 32 bit'], ['Windows7', 'Windows 7 / 8 — 64 bit'], ['Windows7-32', 'Windows 7 / 8 — 32 bit']];
  function recLabel() { try { return w.AethrionDevice ? w.AethrionDevice.recommend() : ''; } catch (e) { return ''; } }
  function dlHtml() {
    var rec = recLabel(), isWin = WIN.some(function (x) { return x[0] === rec; }), star = ' ★ önerilen';
    var opts = WIN.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === (isWin ? rec : 'Windows') ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('');
    return '<div class="aedsDl"><p><b>Windows</b>' + (isWin ? star : '') + '</p><select id="aedsWin" aria-label="Windows sürümü">' + opts + '</select><button data-a="dl" data-p="__win">Windows indir</button>' +
      '<p><b>Mac</b>' + (rec === 'Mac' ? star : '') + '</p><button data-a="dl" data-p="Mac">Mac indir</button>' +
      '<p><b>Linux</b>' + (rec === 'Linux' ? star : '') + '</p><button data-a="dl" data-p="Linux">Linux indir (Ubuntu, Fedora, Debian…)</button>' +
      '<p><b>Pardus</b>' + (rec === 'Pardus' ? star : '') + '</p><button data-a="dl" data-p="Pardus">Pardus indir (Pardus 21/23)</button>' +
      '<p><small>Windows 11 yalnızca 64 bit sürümdür; 32 bit paket Windows 10 içindir. Pardus tarayıcı tarafından Linux olarak algılanabilir; bu durumda Pardus seçeneğini elle seç.</small></p>' +
      (rec === 'phone' ? '<p><small>Telefondasın: ajan bilgisayara kurulur; telefonda “📱 Telefon uygulamasını indir” (Kumanda) kullan.</small></p>' : '') + '</div>';
  }
  function build(label) {
    css(); var st = P.stage(); P.setHead(st, label, 'Bilgisayardaki ajanı canlı izle', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on'); stop();
    var note = function (m, t) { try { P.note(m, t); } catch (e) { } };
    var logged = !!(w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current());
    body.innerHTML = '<div class="aeds">' +
      '<div class="g"><div class="c"><h2>1 · Uygulamayı indir</h2><p>İndirdiğin program komut penceresinde hesabınla giriş yapar, istersen uygulamayı indirip açar.</p>' +
      (logged ? dlHtml() + '<p><a href="./downloads/aethrion-desktop-agent.zip" download>Windows exe dosyasını engelliyor mu? Python paketini (zip) indir</a> — imzasız exe sorunu olmadan çalışır.</p><p>İndirilenler: konsol ajanı (kod/QR ile bağlanır; istersen pencereli uygulamayı da indirip açar).</p>' : '<p><b>İndirmek için önce giriş yap.</b></p>') +
      '<p>Windows SmartScreen uyarısı çıkarsa “Ek bilgi → Yine de çalıştır”. Program imzasız dağıtılır.</p>' +
      '<h2 style="margin-top:14px">🚀 AETHRION Pilot</h2><p>Ekranı izleyip fare ve klavyeyle senin yerine çalışan, sesle komut verilen yardımcı (Skydive tarzı). <b>Ayrı kurulum yok:</b> yukarıdaki Uygulamayı indir → soldaki <b>«Pilot (ekranı izler)»</b> sekmesi. Kısayol: Ctrl+Alt+Space basılı tut = konuş, Esc×2 = durdur.</p>' +
      (logged ? '<p><a href="./downloads/aethrion-desktop-agent.zip" download>Pilot dahil tüm paket (zip)</a> · <a href="./kullanma-rehberi.html#pilot" target="_blank" rel="noopener">Pilot kullanma rehberi</a></p>' : '') + '</div>' +
      '<div class="c"><h2>2 · Bağla</h2><p>Uygulama açılınca ekranda kod ve QR gösterir.</p>' +
      (logged ? '<input id="aedsCode" placeholder="Ajandaki kod (ör. ABCD-2345)" maxlength="12" autocomplete="off"><button data-a="code">Kodu gir</button><button class="s" data-a="scan">📷 QR oku</button><div id="aedsCam"></div>' : '<p><b>Önce siteye giriş yap.</b></p>') + '<p style="margin-top:10px"><button data-a="phone" class="s">📱 Telefon uygulamasını indir</button></p><p><small>Telefondan (Android/iPhone) bilgisayarını sesle veya yazıyla yönet; kapalı PC’yi uyandır.</small></p></div></div>' +
      '<div class="c"><h2>Bağlı cihazların</h2><div id="aedsDevs"><p>Yükleniyor…</p></div></div>' +
      '<div class="c"><h2>Canlı izleme</h2><select id="aedsSel"></select><p>Ajanın yaptıkları burada ve telefonda canlı akar. Telefondan komut verebilir, PC’nin ekranını canlı izleyebilir ve onayları «evet/hayır» ile verebilirsin (Kumanda); bunun için PC’de <b>Uygulama ▸ İzinler</b> bölümündeki iki seçeneği aç.</p><p><a href="./kumanda.html" target="_blank" rel="noopener">📱 Kumanda’yı aç (telefon)</a></p></div>' +
      '<div class="c"><h2>Canlı akış · geçmiş</h2><div class="feed" id="aedsFeed"></div></div>' +
      '<div class="c"><h2>Ajan neler yapabilir?</h2><ul><li>Terminal komutu (<code>cmd …</code>) — uygulamadan verilir, her biri için onay</li><li>Ekranı canlı görüp fare ve klavyeyle insan gibi çalışma: tıklama, çift/üç tık, sağ/orta tık, sürükle-bırak, üzerine gel, yazma, kısayollar, dikey/yatay kaydırma</li><li>Telefondan görev verme, onay verme ve PC ekranını canlı izleme; sesle canlı dinleme (uygulamada)</li><li>Adres açma, uygulama başlatma, beklemelerle çok adımlı görevler</li><li>Yazılı komut (uygulamada); tepsideki «A» simgesi ajanın durumunu gösterir</li><li>Parola/ödeme gibi hassas adımları sana bırakır; tehlikeli komutlar engellenir</li></ul></div></div>';
    var root = body.querySelector('.aeds');
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
      if (a === 'code') approve((root.querySelector('#aedsCode') || {}).value, root, note);
      else if (a === 'scan') startScan(root, note);
      else if (a === 'camstop') { stopCam(); root.querySelector('#aedsCam').innerHTML = ''; }
      else if (a === 'revoke') { if (w.confirm('Bu cihaz hesabından kaldırılsın mı? Ajan oturumu kapanır.')) run('aethrionDeskRevoke', { id: b.getAttribute('data-id') }).then(function () { poll(root); }).catch(function (e) { note(e && e.message, 'error'); }); }
      else if (a === 'dl') { var pl = b.getAttribute('data-p'); if (pl === '__win') { var sel = root.querySelector('#aedsWin'); pl = sel ? sel.value : 'Windows'; } b.disabled = true; run('aethrionDesktopDownload', { platform: pl, kind: 'agent' }).then(function (r) { note('İndirme başlıyor: ' + r.name, 'success'); w.location.href = r.url; }).catch(function (e) { note(e && e.message || 'İndirilemedi', 'error'); }).then(function () { b.disabled = false; }); }
      else if (a === 'phone') { if (typeof w.__aethrionPhoneApp === 'function') w.__aethrionPhoneApp(); else w.open('./kumanda.html', '_blank', 'noopener'); }
      else if (a === 'voice') voice(root, note);
      else send(root, a, note);
    });
    root.addEventListener('change', function (ev) { if (ev.target.id === 'aedsSel') { state.dev = ev.target.value; paint(root); } });
    if (logged) load(root); else root.querySelector('#aedsDevs').innerHTML = '<p>Cihazları görmek için giriş yap.</p>';
    return true;
  }
  /* ?desk=KOD bağlantısı (telefondaki kamera ile QR okutulunca) */
  function deepLink() {
    var c = normCode(location.search); if (!c || !/[?&]desk=/i.test(location.search)) return;
    var n = 0; (function wait() {
      var ok = w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current();
      if (ok) { try { history.replaceState(null, '', location.pathname); } catch (e) { } if (w.aethrionOpenFeature) w.aethrionOpenFeature('AETHRION Masaüstü'); else if (P && P.openFeature) P.openFeature('AETHRION Masaüstü'); w.setTimeout(function () { var r = d.querySelector('.aeds'); if (r) approve(c, r, function (m, t) { try { P.note(m, t); } catch (e) { } }); }, 1200); }
      else if (n++ < 40) w.setTimeout(wait, 1500);
    })();
  }
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin['AETHRION Masaüstü'] = build; deepLink(); } else if (n < 60) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
})(window, document);
