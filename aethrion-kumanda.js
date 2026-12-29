/* AETHRION Kumanda — telefondan AETHRION Masaüstü ajanını (bilgisayar) yönetme uygulaması (PWA).
 * Sunucu tarafı mevcut cihaz kanalını kullanır: aethrionDeskList / aethrionDeskSend / aethrionDeskFeed / aethrionDeskLinkInfo+Approve.
 * Güvenlik: hesabınla giriş (+iki adımlı doğrulama); bilgisayardaki ajan, tehlikeli işlemler için PC'de onay ister.
 * «Hızlı mod» yalnızca PC sahibinin ajanda açıkça izin verdiği düşük riskli komutlarda (site/uygulama aç, ekran görüntüsü) onay atlar. */
(function (w, d) {
  'use strict';
  var APP = null, state = { dev: '', relay: '', devices: [], since: '', events: [], busy: false }, timer = null, rec = null, stream = null, scanning = false;
  var $ = function (id) { return d.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { var e = $('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); w.clearTimeout(toast.t); toast.t = w.setTimeout(function () { e.classList.remove('on'); }, 3500); }
  function run(fn, p) { return w.Parse.Cloud.run(fn, p || {}); }
  function me() { try { return w.Parse.User.current(); } catch (_) { return null; } }

  /* ---------- doğal dil → ajan komutu (saf fonksiyon; test edilir) ---------- */
  var SITES = { 'youtube': 'https://www.youtube.com/', 'google': 'https://www.google.com/', 'gmail': 'https://mail.google.com/', 'spotify': 'https://open.spotify.com/', 'whatsapp': 'https://web.whatsapp.com/', 'netflix': 'https://www.netflix.com/', 'github': 'https://github.com/', 'haritalar': 'https://maps.google.com/', 'harita': 'https://maps.google.com/', 'takvim': 'https://calendar.google.com/', 'drive': 'https://drive.google.com/', 'çeviri': 'https://translate.google.com/', 'instagram': 'https://www.instagram.com/', 'linkedin': 'https://www.linkedin.com/', 'aethrion': 'https://aethrion.dev/', 'twitter': 'https://x.com/', 'x': 'https://x.com/', 'wikipedia': 'https://tr.wikipedia.org/', 'haber': 'https://news.google.com/', 'haberler': 'https://news.google.com/' };
  var APPS = ['hesap makinesi', 'not defteri', 'dosya gezgini'];
  function low(t) { return String(t || '').toLocaleLowerCase('tr-TR').replace(/[.!?]+$/g, '').replace(/\s+/g, ' ').trim(); }
  function plan(raw) {
    var t = low(raw), m;
    t = t.replace(/^(?:hey |hay |merhaba )?(?:aethrion|a\.?ı\.?|ai|jarvis|asistan)[ ,:]+/, '').replace(/\b(?:lütfen|hemen|şimdi|bilgisayarda|bilgisayarıma|bilgisayarımda|pc'?de|pc'?ye|pc de|pc ye|masaüstünde)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    if (/^(?:evet|hayır|hayir|hepsi|tamam|onayla|iptal)$/.test(t)) return { kind: 'cmd', text: t === 'hayir' ? 'hayır' : t, label: 'Onay cevabı: ' + t, risk: 'low' };
    if (/^youtube(?:'u|u| yi|yi)? (?:sitesini )?(?:aç|ac)$/.test(t)) return { kind: 'cmd', text: 'ac https://www.youtube.com/', label: 'YouTube aç', risk: 'low' };
    if (/^(?:uygulama|masaüstü uygulaması|masaüstü paneli) (?:aç|ac|başlat|baslat)$/.test(t)) return { kind: 'cmd', text: 'uygulama aç', label: 'AETHRION masaüstü uygulamasını aç', risk: 'low' };
    if (/^(?:telefon|telefon uygulaması|aethrion kumanda|kumanda) (?:uygulamasını )?(?:aç|ac|başlat|baslat)$/.test(t)) return { kind: 'cmd', text: 'telefon aç', label: 'AETHRION telefon kumandasını aç', risk: 'low' };
    if (/^(?:merhaba|selam|hello|hey|iyi günler|günaydın)$/.test(t)) return { kind: 'goal', text: t, label: 'Selamlaş', risk: 'low' };
    if (/^(dur|durdur|iptal|vazgeç)$/.test(t)) return { kind: 'stop', text: 'dur', label: 'Görevi durdur', risk: 'low' };
    if (/^(ping|test|çevrimiçi misin|orada mısın)$/.test(t)) return { kind: 'cmd', text: 'ping', label: 'Bağlantıyı dene', risk: 'low' };
    if (/^(bilgi|sistem bilgisi|durum)$/.test(t)) return { kind: 'cmd', text: 'bilgi', label: 'Sistem bilgisi', risk: 'low' };
    if (/^(?:wake on lan |wol )?(?:uyandırma|wol) (?:durumu|durumunu|teşhisi|teşhisini|tanılaması)(?: kontrol et)?$/.test(t)) return { kind: 'cmd', text: 'wol-durum', label: 'Wake-on-LAN teşhisi', risk: 'low' };
    if (/^(?:wake on lan |wol )?(?:hazırla|hazirla|izinleri etkinleştir)$/.test(t)) return { kind: 'cmd', text: 'wol-hazirla', label: 'Windows WOL izinlerini hazırla', risk: 'mid' };
    if (/^(?:uzaktan kontrol|uzak kontrol) (?:hazırla|hazirla|kur)$/.test(t)) return { kind: 'cmd', text: 'uzak-kontrol-hazirla', label: 'Uzaktan kontrol izinlerini hazırla', risk: 'high' };
    if (/^(?:uzaktan kontrol|uzak kontrol) (?:kapat|iptal et)$/.test(t)) return { kind: 'cmd', text: 'uzak-kontrol-kapat', label: 'Uzaktan kontrol izinlerini kaldır', risk: 'mid' };
    if ((m = t.match(/^wol izin ((?:[0-9a-f]{2}[:\\-]?){6})$/)) && m[1].replace(/[^0-9a-f]/g, '').length === 12) return { kind: 'cmd', text: 'wol-izin ' + m[1], label: 'Bu MAC için uzaktan WOL izni ver', risk: 'mid' };
    if ((m = t.match(/^wol izin kaldır ((?:[0-9a-f]{2}[:\\-]?){6})$/)) && m[1].replace(/[^0-9a-f]/g, '').length === 12) return { kind: 'cmd', text: 'wol-izin-kaldir ' + m[1], label: 'Bu MAC için WOL iznini kaldır', risk: 'mid' };
    if ((m = t.match(/^(?:kapalı )?(?:bilgisayarı|pc'?yi|pc yi|makineyi)?\s*(?:uyandır|uyandir|aç|ac|başlat)\s+((?:[0-9a-f]{2}[:\-]?){6})$/)) && m[1].replace(/[^0-9a-f]/g, '').length === 12) return { kind: 'cmd', text: 'uyandir ' + m[1], label: 'Kapalı PC\'yi uyandır (Wake-on-LAN)', risk: 'mid' };
    if (/^(?:ollama(?:'?yı| yı)?|yerel (?:yapay zeka|model)) (?:kur|yükle)$/.test(t)) return { kind: 'cmd', text: 'ollama kur', label: 'Ollama kur (PC onaylar)', risk: 'mid' };
    if ((m = t.match(/^ollama model (llama3\.2:3b|qwen2\.5:3b|gemma2:2b|phi3:mini)$/))) return { kind: 'cmd', text: 'ollama model ' + m[1], label: 'Yerel model indir', risk: 'mid' };
    if ((m = t.match(/^(?:başlat|baslat|programı başlat|program aç) ([a-z0-9çğıöşü ._+-]{1,60})$/))) return { kind: 'cmd', text: 'baslat ' + m[1], label: 'Program başlat: ' + m[1], risk: 'mid' };
    if (/^dosya aç /.test(t) && (m = String(raw).trim().match(/^(?:hey |hay |merhaba )?(?:(?:aethrion|jarvis|asistan|ai)[ ,:]+)?(?:lütfen |hemen )*dosya a[çc] ([^\n]{1,200})$/i))) return { kind: 'cmd', text: 'dosya ' + m[1].trim(), label: 'Dosya aç: ' + m[1].trim(), risk: 'mid' };
    if ((m = t.match(/^(?:(?:bilgisayarı|bilgisayarı|pc'?yi|pc yi|makineyi) )?(kapat|yeniden başlat|restart|uyut|uykuya al|hazırda beklet|kilitle|oturumu kapat|çıkış yap)$/)) && (/^(?:bilgisayarı|pc'?yi|pc yi|makineyi) /.test(t) || /^(yeniden başlat|restart|uyut|uykuya al|hazırda beklet|kilitle|oturumu kapat)$/.test(t))) {
      var pw = { 'kapat': ['kapat', 'Bilgisayarı kapat', 'high'], 'yeniden başlat': ['yeniden', 'Yeniden başlat', 'high'], 'restart': ['yeniden', 'Yeniden başlat', 'high'], 'uyut': ['uyku', 'Uykuya al', 'mid'], 'uykuya al': ['uyku', 'Uykuya al', 'mid'], 'hazırda beklet': ['hazirda', 'Hazırda beklet', 'mid'], 'kilitle': ['kilitle', 'Ekranı kilitle', 'low'], 'oturumu kapat': ['oturumu-kapat', 'Oturumu kapat', 'high'], 'çıkış yap': ['oturumu-kapat', 'Oturumu kapat', 'high'] }[m[1]];
      return { kind: 'cmd', text: 'guc ' + pw[0], label: pw[1], risk: pw[2] };
    }
    if (/^(?:kapatmayı|yeniden başlatmayı|kapanmayı) iptal(?: et)?$/.test(t)) return { kind: 'cmd', text: 'guc iptal', label: 'Kapatmayı iptal et', risk: 'low' };
    if (/^(mac adresi|mac adresim|mac)$/.test(t)) return { kind: 'cmd', text: 'mac', label: 'MAC adresini göster', risk: 'low' };
    if (/^(ekran görüntüsü al|ekran görüntüsü|ekranı kaydet|ekranı görüntüle|ekran al)$/.test(t)) return { kind: 'cmd', text: 'ekran', label: 'Ekran görüntüsü', risk: 'low' };
    if (/^(ajanı kapat|ajanı durdur|kumandayı kapat)$/.test(t)) return { kind: 'cmd', text: 'kapat', label: 'Masaüstü ajanını kapat', risk: 'high' };
    if ((m = /^(?:cmd|komut|kabuk)\s+(.+)$/.exec(t))) return { kind: 'cmd', text: 'cmd ' + m[1].slice(0, 300), label: 'Kabuk komutu', risk: 'high' };
    if ((m = /^(?:yaz|şunu yaz|şunu yaz:)\s*[:]?\s*(.+)$/.exec(t))) return { kind: 'cmd', text: 'yaz ' + String(raw).replace(/^[^]*?yaz[: ]*/i, '').slice(0, 400), label: 'Yaz', risk: 'mid' };
    if ((m = /^(?:tuş|tus|bas)\s+([a-z0-9+ ]+)$/.exec(t))) return { kind: 'cmd', text: 'tus ' + m[1].replace(/\s+/g, ''), label: 'Tuş: ' + m[1], risk: 'mid' };
    if ((m = /^(?:youtube(?:'?da| da)?|yt)\s+(.+?)\s+(?:ara|aç|ac|izle|çal)$/.exec(t)) || (m = /^(.+?)\s+(?:youtube'?da|youtube da)\s+(?:ara|aç|izle|çal)$/.exec(t)) || (m = /^(.+?)\s+(?:çal|izle)$/.exec(t))) {
      var q = m[1]; if (q && !SITES[q]) return { kind: 'cmd', text: 'ac https://www.youtube.com/results?search_query=' + encodeURIComponent(q), label: 'YouTube: ' + q, risk: 'low' };
    }
    if ((m = /^(?:google'?da|google da|internette|web'?de|webde)\s+(.+?)\s+ara$/.exec(t)) || (m = /^(.+?)\s+(?:ara|araştır)$/.exec(t))) { if (!SITES[m[1]]) return { kind: 'cmd', text: 'ac https://www.google.com/search?q=' + encodeURIComponent(m[1]), label: 'Ara: ' + m[1], risk: 'low' }; }
    if ((m = /^(.+?)\s+(?:aç|ac|başlat|çalıştır|git)$/.exec(t)) || (m = /^(?:aç|ac|başlat)\s+(.+)$/.exec(t))) {
      var n = m[1].replace(/['’](?:ı|i|u|ü|yı|yi)$/, '').replace(/\s+(?:sitesini|sitesi|uygulamasını|uygulaması|programını)$/, '').trim();
      if (SITES[n]) return { kind: 'cmd', text: 'ac ' + SITES[n], label: n.charAt(0).toLocaleUpperCase('tr-TR') + n.slice(1) + ' aç', risk: 'low' };
      if (APPS.indexOf(n) !== -1) return { kind: 'cmd', text: 'uygulama ' + n, label: n + ' aç', risk: 'low' };
      if (/^(?:https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/.test(n)) return { kind: 'cmd', text: 'ac ' + (/^https?:/.test(n) ? n : 'https://' + n), label: 'Aç: ' + n, risk: 'low' };
    }
    return { kind: 'goal', text: String(raw).trim().slice(0, 600), label: 'Yapay zekâ görevi', risk: 'mid' };
  }

  /* ---------- arayüz ---------- */
  function view(html) { $('app').innerHTML = html; }
  function setDevBar() {
    var s = $('dev'), has = state.devices.length > 0; s.classList.toggle('hide', !has); $('out').classList.toggle('hide', !me());
    s.innerHTML = state.devices.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === state.dev ? ' selected' : '') + '>' + (x.online ? '🟢 ' : '⚪ ') + esc(x.label) + '</option>'; }).join('');
    var cur = state.devices.filter(function (x) { return x.id === state.dev; })[0]; $('dot').className = 'dot' + (cur && cur.online ? ' on' : '');
  }
  function loginView(msg) {
    view('<section class="card"><h2>Giriş</h2><p class="mut">AETHRION hesabınla giriş yap; bilgisayarındaki ajan aynı hesaba bağlı olmalı.</p><input id="em" type="email" autocomplete="username" placeholder="E-posta"><div style="height:8px"></div><input id="pw" type="password" autocomplete="current-password" placeholder="Şifre"><div style="height:10px"></div><button id="go" style="width:100%">Giriş yap</button><p id="msg" class="t-err">' + esc(msg || '') + '</p><p class="mut"><small>Hesabın yok mu? <a href="./index.html">aethrion.dev</a> üzerinden oluştur.</small></p></section>');
    var go = $('go'); function submit() {
      var em = $('em').value.trim(), pw = $('pw').value; if (!em || !pw) { $('msg').textContent = 'E-posta ve şifre gerekli.'; return; }
      go.disabled = true; $('msg').textContent = '';
      w.Parse.User.logIn(em, pw).catch(function () { return run('aethrionLoginWithEmail', { email: em, password: pw }).then(function (r) { if (!r || !r.success || !r.sessionToken) throw new Error((r && r.error) || 'E-posta veya şifre hatalı.'); return w.Parse.User.become(r.sessionToken); }); })
        .then(afterLogin).catch(function (e) { go.disabled = false; $('msg').textContent = (e && e.message) || 'Giriş başarısız.'; });
    }
    go.onclick = submit; $('pw').onkeydown = function (e) { if (e.key === 'Enter') submit(); };
  }
  function afterLogin() {
    return run('aethrionTotpStatus').then(function (s) {
      if (s && s.enabled && !s.verified) return totpView();
      return home();
    }, function () { return home(); });
  }
  function totpView(msg) {
    view('<section class="card"><h2>🔐 Doğrulama kodu</h2><p class="mut">İki adımlı doğrulama açık. 6 haneli kodu veya yedek kodu gir.</p><input id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="32" placeholder="Kod"><div style="height:10px"></div><button id="vf" style="width:100%">Doğrula</button><p id="msg" class="t-err">' + esc(msg || '') + '</p></section>');
    function go() { var c = $('cd').value; if (!c) return; $('vf').disabled = true; run('aethrionTotpVerify', { code: c }).then(home, function (e) { totpView((e && e.message) || 'Kod hatalı.'); }); }
    $('vf').onclick = go; $('cd').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }
  /* Köprü: evde 7/24 açık, yalnızca uyandırma yapan küçük cihaz (aethrion_kopru.py). */
  function isBridge(x) { return !!x && /^köprü/i.test(String(x.label || '')); }
  function loadDevices() {
    return run('aethrionDeskList').then(function (r) {
      state.devices = (r && r.devices) || [];
      if (!state.devices.some(function (x) { return x.id === state.dev; })) state.dev = ((state.devices.filter(function (x) { return !isBridge(x); })[0] || state.devices[0]) || {}).id || '';
      try { w.localStorage.setItem('aethrion_kumanda_dev', state.dev); } catch (_) {}
      setDevBar();
    });
  }
  function home() {
    stopTimer(); setDevBar();
    return loadDevices().then(function () {
      if (!state.devices.length) return pairView();
      if (START_DECK) return deckView();
      var cur = state.devices.filter(function (x) { return x.id === state.dev; })[0] || {};
      view('<section class="card"><div class="row"><a href="streamdeck.html" style="flex:1;text-decoration:none"><b>🎛 AETHRION Stream Deck</b><br><small class="mut">Telefonunu tuş panosuna çevir: medya, ses, kısayollar, widget’lar</small></a></div></section>' + (cur.online ? '' : '<section class="card" style="border-color:var(--ae-a,#1fe0a1)"><h2>⏻ PC’yi tek tuşla aç</h2><p class="mut"><small>Evdeki Köprü (7/24 açık küçük cihaz) PC’yi uyandırır. İnternetin neresinde olursan ol çalışır; router’da port açmak gerekmez.</small></p><button id="pcOpen" style="width:100%;padding:16px;font-size:18px">⏻ PC’yi aç</button><p class="mut" id="pcState" role="status"><small>' + (state.devices.some(isBridge) ? 'Köprü bağlı ✅' : 'Köprü bağlı değil — aşağıdaki “Kapalı PC’yi aç” kartında kurulum var.') + '</small></p></section>') + '<section class="card"><h2>' + esc(cur.label || 'Bilgisayar') + ' <small class="mut">· ' + (cur.online ? 'çevrimiçi' : 'çevrimdışı — ajan kapalı olabilir') + '</small></h2>' +
        '<div class="row"><textarea id="tx" rows="2" placeholder="Örn. «YouTube aç», «hesap makinesi aç», «yarınki toplantıyı takvime ekle»…" style="flex:1"></textarea><button class="mic" id="mic" aria-label="Sesle komut">🎙</button></div>' +
        '<div class="row" style="margin-top:8px"><button id="send" style="flex:1">Gönder</button><button class="s" id="stop">⏹ Durdur</button></div><p class="mut" id="hint"><small>Bilinen komutlar anında çalışır; diğer her şey yapay zekâ görevi olur (ekranı görür, adım adım yapar). Önemli işlemler bilgisayarında onay ister.</small></p></section>' +
        '<section class="card" id="askBar" style="display:none;border-color:#ffb02e"><h2>✋ Onayın gerekiyor</h2><p id="askTx" class="mut"></p><div class="row"><button id="askYes" style="flex:1">✅ Evet</button><button class="s" id="askAll">Hepsine evet</button><button class="s" id="askNo" style="flex:1">❌ Hayır</button></div><p class="mut"><small>PC’de «Uygulama ▸ İzinler ▸ Telefondan onay ver» açık olmalı. Terminal komutları yalnızca bilgisayarda onaylanır.</small></p></section>' +
        '<section class="card"><h2>👁 Canlı ekran</h2><p class="mut"><small>PC’nin ekranını telefonda canlı izle. PC’de «Uygulama ▸ İzinler ▸ Canlı ekran» açık olmalı; izlerken PC’de uyarı görünür. Kapatınca görüntü silinir.</small></p><div class="row"><button id="liveGo" style="flex:1">▶ İzlemeyi başlat</button><button class="s" id="liveStop">⏹ Kapat</button></div><p class="mut" id="liveSt"><small>Kapalı.</small></p><img id="liveImg" alt="Canlı ekran" style="width:100%;border-radius:8px;display:none;background:#000"><div class="row" style="margin-top:8px"><input id="ptQ" placeholder="Örn: Ayarlara nasıl girerim?" style="flex:1" aria-label="Nereyi göstereyim?"><button class="s" id="ptGo">👆 Göster</button></div><p class="mut"><small>Yapay zekâ canlı karede dokunulacak yeri işaretler; PC’de hiçbir şeye tıklamaz.</small></p></section>' +
        '<section class="card"><h2>🕵 İddia doğrula</h2><p class="mut"><small>Haberi yaz ya da ekran görüntüsü ver; kaynaklara bakıp DOĞRU / YALAN / DOĞRULANAMADI damgası vurur. Kaynak yoksa tahmin yürütmez.</small></p><div id="factHost"></div></section>' +
        '<section class="card"><h2>📚 Kitaplık</h2><p class="mut"><small>Rafın fotoğrafını çek; okunan kitaplardan birini seç, künye ve özet gelsin; «Rafa koy» ile listene ekle.</small></p><div id="bookHost"></div></section>' +
        '<section class="card"><h2>🎙 “Hey Aethrion”</h2><p class="mut"><small>Açıkken sayfa ön plandayken sürekli dinler; «Hey Aethrion, …» ya da «Hey Jarvis, …» dediğinde komutu PC’ye gönderir. Mikrofon açıkken kırmızı gösterge yanar; istediğin an kapat. Telefon ekranı kapanınca tarayıcı dinlemeyi durdurur.</small></p><div class="row"><button class="s" id="wakeTg" aria-pressed="false">🎙 Uyandırma sözünü aç</button></div><p class="mut" id="wakeSt" role="status"><small>Kapalı.</small></p></section>' +
        '<section class="card"><h2>Hızlı</h2><div class="grid">' +
        [['▶️', 'YouTube', 'youtube aç'], ['🎵', 'Spotify', 'spotify aç'], ['🌐', 'Google', 'google aç'], ['✉️', 'Gmail', 'gmail aç'], ['💬', 'WhatsApp', 'whatsapp aç'], ['🗺️', 'Harita', 'haritalar aç'], ['🧮', 'Hesap mak.', 'hesap makinesi aç'], ['📝', 'Not defteri', 'not defteri aç'], ['📸', 'Ekran görüntüsü', 'ekran görüntüsü al']].map(function (q) { return '<button data-q="' + esc(q[2]) + '"><span>' + q[0] + '</span>' + esc(q[1]) + '</button>'; }).join('') + '</div></section>' +
        '<section class="card"><h2>Canlı işlem akışı</h2><div class="feed" id="feed"><div class="mut">Henüz hareket yok.</div></div></section>' +
        '<section class="card"><h2>🌐 Dünyanın her yerinden güvenli kontrol</h2><p class="mut"><small>Telefon ve bilgisayar doğrudan birbirinin IP adresine ihtiyaç duymaz: telefon AETHRION hesabıyla HTTPS üzerinden komut yollar, masaüstü ajanı dışarıya yaptığı bağlantıyla komutları alır. Port yönlendirme gerekmez.</small></p><p class="mut"><small>PC’nin başında değilken fare/klavye ve ekran görevlerinin onay beklemeden çalışması için bilgisayarın AETHRION ajan konsoluna bir kez <code>uzak-kontrol-hazirla</code> yaz ve yerel onayı ver. Terminal ve güç işlemleri yine ayrı onay ister. Geri almak için <code>uzak-kontrol-kapat</code>.</small></p></section>' +
        '<section class="card"><h2>⚡ Güç</h2><div class="grid"><button class="s" data-q="bilgisayarı kapat">⏻ Kapat</button><button class="s" data-q="yeniden başlat">🔄 Yeniden</button><button class="s" data-q="uyut">🌙 Uyut</button><button class="s" data-q="kilitle">🔒 Kilitle</button><button class="s" data-q="hazırda beklet">❄️ Hazırda</button><button class="s" data-q="kapatmayı iptal et">↩ İptal</button></div><p class="mut"><small>Kapatma zorlamasızdır: kaydedilmemiş işler için uygulamalar sorar; Windows’ta 60 sn içinde iptal edilebilir. Uykudan/kapalıdan uyandırma aşağıda.</small></p></section>' +
        '<section class="card"><h2>⏻ Kapalı PC’yi aç</h2><p class="mut"><small>İnternetin neresinde olursan ol, uyandırma komutu AETHRION bulutu üzerinden aynı ev ağındaki açık röle bilgisayarına gider. Röle, hedef PC ile aynı yerel ağda olmalı.</small></p><label for="relayDev">Ev ağında açık olan röle bilgisayar</label><select id="relayDev" style="width:100%;max-width:none;margin:6px 0 10px"><option value="">Tek çevrimiçi röleyi otomatik seç</option>' + state.devices.filter(function (x) { return x.id !== cur.id; }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === state.relay ? ' selected' : '') + '>' + esc(x.label) + (x.online ? ' · çevrimiçi' : ' · çevrimdışı') + '</option>'; }).join('') + '</select><div class="row"><button class="s" id="wake" style="flex:1">Röle üzerinden uyandır</button><button class="s" id="routerWake" style="flex:1">Router WOL rehberi</button></div><details><summary class="mut"><small><b>Köprü kurulumu (önerilen, 5 dk)</b></small></summary><ol class="mut"><small><li>Evde 7/24 açık bir cihaz seç: Raspberry Pi, NAS, eski mini PC veya Termux’lu eski Android telefon (Python 3 yeterli).</li><li>Ona <code>desktop-agent</code> klasörünü kopyala ve <code>python3 aethrion_kopru.py</code> çalıştır; ekrandaki kodu/QR’ı buradan onayla.</li><li>Aynı cihazda: <code>python3 aethrion_kopru.py --izin AA:BB:CC:DD:EE:FF</code> (PC’nin Ethernet MAC’i; PC açıkken «mac» yazınca görünür).</li><li>Akıllı prizle açılan PC için (BIOS: «AC Power Loss → Power On»): <code>--priz-ayarla http://192.168.1.50/relay/0?turn=on http://192.168.1.50/relay/0?turn=off</code></li><li>PC’de BIOS/UEFI ve Ethernet kartında Wake-on-LAN açık olsun.</li></small></ol></details><p class="mut"><small>Röle PC’de bir kez <code>wol-izin MAC</code> komutunu çalıştırıp kalıcı izin için A seç. Hedef PC Ethernet/WOL, BIOS/UEFI ve NIC desteğine sahip olmalı. Router yönetim panelini internete doğrudan açma.</small></p></section>' +
        '<section class="card"><h2>Bilgisayarlar</h2><div class="row"><button class="s" id="add" style="flex:1">➕ QR ile PC bağla</button><button class="s" id="del">Kaldır</button></div><p class="mut"><small>PC’de ajanı çalıştır: ekranda kod ve QR çıkar. Burada okutup onaylarsın.</small></p></section>');
      try { if (cur.online && cur.id && !w.localStorage.getItem(macKey(cur.id))) run('aethrionDeskSend', { deviceId: cur.id, kind: 'cmd', text: 'bilgi' }).catch(function () {}); } catch (_) {}
      bind(); tick(true); timer = w.setInterval(function () { if (!d.hidden) tick(false); }, 3000);
      if (/[?&]mic=1/.test(w.location.search)) w.setTimeout(function () { listen(); }, 400);
    }).catch(function (e) { view('<section class="card"><h2>Bağlanamadı</h2><p class="t-err">' + esc((e && e.message) || 'Sunucuya ulaşılamadı.') + '</p><button id="rt">Tekrar dene</button></section>'); var b = $('rt'); if (b) b.onclick = home; });
  }
  function pairView() {
    view('<section class="card"><h2>🖥 Bilgisayarını bağla</h2><ol class="mut"><li>PC’ye <b>AETHRION Masaüstü Ajanı</b>’nı kur (siteden: Masaüstü paneli).</li><li>Ajanı çalıştır; ekranda <b>kod ve QR</b> çıkar.</li><li>Aşağıdan QR’ı okut ya da kodu yaz, onayla.</li></ol><button id="add" style="width:100%">📷 QR okut</button><div style="height:8px"></div><input id="code" placeholder="veya kodu yaz (ABCD-1234)" maxlength="9" autocapitalize="characters"><div style="height:8px"></div><button class="s" id="cg" style="width:100%">Kodla bağla</button><div id="cam"></div><p id="msg" class="t-err"></p></section>');
    $('add').onclick = scan; $('cg').onclick = function () { approve($('code').value); };
  }
  function normCode(raw) { var t = String(raw || '').toUpperCase(), m = t.match(/[?&]DESK=([A-Z0-9-]{8,9})/); if (m) t = m[1]; t = t.replace(/[^A-Z0-9]/g, ''); return t.length === 8 ? t : ''; }
  function approve(raw) {
    var c = normCode(raw); if (!c) { toast('Kod 8 karakter olmalı.'); return; }
    run('aethrionDeskLinkInfo', { code: c }).then(function (i) {
      if (!w.confirm('“' + (i.label || 'Masaüstü') + '” (' + (i.platform || '') + ') bilgisayarı hesabına bağlansın mı?\nBu bilgisayar senin izninle komut ve ekran görevleri alabilir.')) return;
      return run('aethrionDeskLinkApprove', { code: c }).then(function (r) { if (r && r.device) state.dev = r.device.id; toast('✅ Bilgisayar bağlandı.'); return home(); });
    }).catch(function (e) { toast((e && e.message) || 'Bağlanamadı.'); });
  }
  function stopCam() { scanning = false; if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } var b = $('cam'); if (b) b.innerHTML = ''; }
  function scan() {
    var box = $('cam'); if (!box) { pairView(); box = $('cam'); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Kamera desteklenmiyor; kodu yaz.'); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
      stream = s; scanning = true; box.innerHTML = '<video playsinline muted></video><p class="mut">QR’ı kameraya göster…</p><button class="s" id="cs">Kamerayı kapat</button>';
      $('cs').onclick = stopCam; var v = box.querySelector('video'); v.srcObject = s; v.play();
      var det = w.BarcodeDetector ? new w.BarcodeDetector({ formats: ['qr_code'] }) : null, cv = d.createElement('canvas'), cx = cv.getContext('2d'), jsq = null;
      function done(txt) { var c = normCode(txt); if (!c) return false; stopCam(); approve(c); return true; }
      function loop() {
        if (!scanning) return;
        if (v.readyState >= 2) {
          if (det) { det.detect(v).then(function (r) { if (r && r[0] && done(r[0].rawValue)) return; w.setTimeout(loop, 250); }).catch(function () { w.setTimeout(loop, 400); }); return; }
          if (jsq) { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); var im = cx.getImageData(0, 0, cv.width, cv.height), r = jsq(im.data, im.width, im.height); if (r && done(r.data)) return; }
        }
        w.setTimeout(loop, 250);
      }
      if (det) loop(); else { var sc = d.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = function () { jsq = w.jsQR; loop(); }; sc.onerror = function () { stopCam(); toast('QR okuyucu yüklenemedi; kodu yaz.'); }; d.head.appendChild(sc); }
    }).catch(function () { toast('Kamera izni verilmedi; kodu elle yaz.'); });
  }

  /* ---------- komut gönder / akış ---------- */
  function send(text) {
    var forceWake = false, mw = String(text || '').trim().match(/^(?:aethrion |jarvis |ai )?(?:lütfen )?(?:kapalı )?(?:pc'?yi|pc yi|bilgisayarı|bilgisayarımı|makineyi)\s+(?:aç|ac|uyandır|uyandir|başlat)(?:\s+(?:ve|sonra|ardından)\s+([\s\S]+))?$/i);
    if (mw) { forceWake = true; text = mw[1] || ''; if (!text.trim()) { wake(); return; } }
    var p = plan(text); if (!p) { toast('Bir komut yaz veya söyle.'); return; }
    if (!state.dev) { toast('Önce bir bilgisayar bağla.'); return; }
    if (p.risk === 'high' && !w.confirm(p.label + '\n\n' + p.text + '\n\nGerçekten gönderilsin mi? (Bilgisayarda ayrıca onay istenir.)')) return;
    var cur = state.devices.filter(function (x) { return x.id === state.dev; })[0];
    var offline = cur && !cur.online;
    $('send') && ($('send').disabled = true);
    var pre = (offline || forceWake) && cur ? wakeTarget(cur, false) : Promise.resolve(false);
    pre.then(function (woke) {
      if (offline && !woke && !w.confirm('Bilgisayar çevrimdışı ve uyandırılamadı (MAC / evde açık başka ajan yok). Komut kuyruğa alınır, ajan açılınca işlenir. Gönderilsin mi?')) { return; }
      return run('aethrionDeskSend', { deviceId: state.dev, kind: p.kind, text: p.text }).then(function () {
        toast((woke ? '⏻ PC uyandırılıyor, komut sırada: ' : '➡ ') + p.label); var t = $('tx'); if (t) t.value = ''; tick(true);
      });
    }).catch(function (e) { toast((e && e.message) || 'Gönderilemedi.'); }).then(function () { var s = $('send'); if (s) s.disabled = false; });
  }
  function macKey(id) { return 'aethrion_kumanda_mac_' + id; }
  function learnMac(e) {
    var m = e && e.text && String(e.text).match(/MAC: ((?:[0-9a-f]{2}:){5}[0-9a-f]{2})/i);
    if (m && e.deviceId) { try { w.localStorage.setItem(macKey(e.deviceId), m[1].toLowerCase()); } catch (_) {} }
  }
  /* Router'ın kendi WOL özelliği, evde ikinci bilgisayar gerektirmeyen alternatiftir. */
  function routerWakeGuide(tgt, ask) {
    var bridges = state.devices.filter(function (x) { return x.id !== tgt.id && x.online && isBridge(x); });
    if (bridges.length) {
      return run('aethrionDeskSend', { deviceId: bridges[0].id, kind: 'cmd', text: 'pc-ac' }).then(function () {
        toast('Köprüye iletildi: ' + bridges[0].label + ' PC’yi uyandırıyor.'); return true;
      }, function () { return false; });
    }
    var mac = ''; try { mac = w.localStorage.getItem(macKey(tgt.id)) || ''; } catch (_) {}
    if (!mac && ask) mac = w.prompt('“' + tgt.label + '” bilgisayarının Ethernet MAC adresi:', '') || '';
    var h = String(mac || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
    if (h.length !== 12) { if (ask) toast('Önce bilgisayarın Ethernet MAC adresini kaydet.'); return false; }
    mac = h.match(/../g).join(':');
    try { w.localStorage.setItem(macKey(tgt.id), mac); } catch (_) {}
    var guide = 'Router üzerinden uyandırma — hedef: ' + mac +
      '\n\n1. Telefonun ev Wi-Fi ağına bağlı olsun.\n2. Modem/router yönetim panelini aç.\n3. “Wake on LAN”, “WOL” veya “Ağ aygıtını uyandır” bölümünü bul.\n4. Ethernet MAC adresini girip Wake/Start seç.\n\nRouter bu özelliği desteklemiyorsa güvenli VPN ile eve bağlanan, WOL gönderebilen router/NAS gerekir. MAC adresi tek başına uzaktan paket göndermez.';
    if (ask && !w.confirm(guide + '\n\nRouter yönetim panelini şimdi açmak ister misin?')) return false;
    if (ask) {
      var gateway = w.prompt('Modem/router yerel IP adresi (ör. 192.168.1.1):', '192.168.1.1');
      if (gateway) {
        gateway = gateway.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
        var ipv4 = gateway.split('.').map(Number);
        var privateIp = ipv4.length === 4 && ipv4.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 255; }) &&
          (ipv4[0] === 10 || (ipv4[0] === 192 && ipv4[1] === 168) || (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31));
        if (!privateIp) { toast('Yalnızca ev ağındaki özel IPv4 adresini gir (10.x, 172.16–31.x veya 192.168.x).'); return false; }
        w.open('http://' + gateway, '_blank', 'noopener');
      }
    }
    toast('Router WOL rehberi: hedef MAC ' + mac + ' · Router destekliyorsa kendi panelinden uyandır.');
    return true;
  }

  /* Evde başka ajan yoksa router'ın yerleşik WOL özelliğine geçiş rehberi gösterilir. */
  function wakeTarget(tgt, ask) {
    var mac = ''; try { mac = w.localStorage.getItem(macKey(tgt.id)) || ''; } catch (_) {}
    if (!mac && ask) { mac = w.prompt('“' + tgt.label + '” için MAC adresi (PC açıkken «mac» yazarak öğrenilir):', '') || ''; }
    var h = mac.replace(/[^0-9a-f]/gi, '').toLowerCase(); if (h.length !== 12) { if (ask) toast('MAC adresi geçersiz.'); return Promise.resolve(false); }
    mac = h.match(/../g).join(':'); try { w.localStorage.setItem(macKey(tgt.id), mac); } catch (_) {}
    var onlineRelays = state.devices.filter(function (x) { return x.id !== tgt.id && x.online; });
    var relay = onlineRelays.filter(function (x) { return x.id === state.relay; })[0] || null;
    if (!relay && onlineRelays.length === 1) relay = onlineRelays[0];
    if (!relay) {
      if (ask && onlineRelays.length > 1) toast('Birden fazla çevrimiçi cihaz var. Uyandırılacak PC ile aynı ev ağına bağlı röleyi seç.');
      else if (ask) routerWakeGuide(tgt, true);
      return Promise.resolve(false);
    }
    return run('aethrionDeskSend', { deviceId: relay.id, kind: 'cmd', text: 'uyandir ' + mac }).then(function () {
      toast('Uyandırma komutu ' + relay.label + ' rölesine iletildi. İlk kullanımda röle bilgisayarında bu MAC için A ile kalıcı WOL izni ver.');
      return true;
    }, function () { return false; });
  }
  var watchTimer = 0;
  function pcState(t) { var e = $('pcState'); if (e) e.textContent = t; }
  /* Tek tuş: uyandırma gönderilir, PC çevrimiçi olana kadar (en çok 4 dk) izlenir. */
  function pcOpen() {
    var tgt = state.devices.filter(function (x) { return x.id === state.dev; })[0];
    if (!tgt) { toast('Önce bilgisayarı bağla.'); return; }
    if (tgt.online) { pcState('PC zaten çevrimiçi ✅'); return; }
    pcState('Uyandırma gönderiliyor…');
    wakeTarget(tgt, true).then(function (ok) {
      if (!ok) { pcState('Gönderilemedi. Evde açık bir Köprü ya da ajanlı cihaz gerekir (aşağıdaki kurulum kartına bak).'); return; }
      var tries = 0; pcState('Sinyal gönderildi. PC açılıyor…'); if (watchTimer) w.clearInterval(watchTimer);
      watchTimer = w.setInterval(function () {
        tries++;
        loadDevices().then(function () {
          var cur = state.devices.filter(function (x) { return x.id === tgt.id; })[0];
          if (cur && cur.online) { w.clearInterval(watchTimer); watchTimer = 0; toast('✅ PC açıldı ve ajan çevrimiçi.'); home(); }
          else if (tries >= 60) { w.clearInterval(watchTimer); watchTimer = 0; pcState('PC 4 dakikada çevrimiçi olmadı. BIOS/WOL ayarlarını ve Köprü’nün çalıştığını kontrol et.'); }
          else pcState('PC açılıyor… (' + (tries * 4) + ' sn)');
        }, function () {});
      }, 4000);
    });
  }
  /* ---------- Stream Deck ---------- */
  var START_DECK = /[?&]deck=1\b/.test((w.location || {}).search || '') || (d.body && d.body.getAttribute('data-start') === 'deck');
  var deckCtl = null;
  function curDev() { return state.devices.filter(function (x) { return x.id === state.dev; })[0] || null; }
  /* Deck tuşu → ajana komut. Çevrimdışı PC'ye komut kuyruğa alınmaz (sonradan beklenmedik çalışmasın). */
  function sendRaw(kind, text, label) {
    var cur = curDev();
    if (!cur) return Promise.reject(new Error('Önce bir bilgisayar seç.'));
    if (!cur.online) return Promise.reject(new Error('PC çevrimdışı görünüyor. Önce «⏻ PC’yi uyandır» düğmesine bas.'));
    return run('aethrionDeskSend', { deviceId: state.dev, kind: kind, text: text }).then(function (r) { return r; });
  }
  function deckView() {
    stopTimer(); setDevBar();
    var cur = curDev() || {};
    view('<div class="row" style="justify-content:space-between"><span class="mut"><small>' + (cur.online ? '🟢 ' : '⚪ ') + esc(cur.label || '') + (cur.online ? '' : ' — çevrimdışı') + '</small></span><a class="s" href="kumanda.html" style="padding:8px 12px;border-radius:10px;background:#11312b;border:1px solid var(--line);text-decoration:none">⌨ Kumanda</a></div><div id="deckHost"></div>');
    if (deckCtl) { try { deckCtl.destroy(); } catch (_) {} deckCtl = null; }
    if (!w.AethrionDeck) { $('deckHost').textContent = 'Stream Deck bileşeni yüklenemedi; sayfayı yenile.'; return; }
    deckCtl = w.AethrionDeck.mount($('deckHost'), { run: run, sendCmd: sendRaw, wake: function () { wake(); return Promise.resolve(); }, deviceId: function () { return state.dev; } });
    timer = w.setInterval(function () { loadDevices().catch(function () {}); }, 20000);
  }
  function wake() {
    var tgt = state.devices.filter(function (x) { return x.id === state.dev; })[0];
    if (!tgt) { toast('Önce uyandırılacak bilgisayarı seç.'); return; }
    wakeTarget(tgt, true).then(function (ok) { if (ok) toast('⏻ Uyandırma sinyali sıraya alındı — röle PC’de onay gerekebilir.'); });
  }
  function feedHtml() {
    var ev = state.events.filter(function (e) { return !state.dev || e.deviceId === state.dev; }).slice(-60);
    if (!ev.length) return '<div class="mut">Henüz hareket yok.</div>';
    return ev.map(function (e) { var t = e.at ? new Date(e.at).toLocaleTimeString('tr-TR') : ''; return '<div class="t-' + esc(e.type) + '">' + esc(t) + ' · ' + esc(e.text) + '</div>'; }).join('');
  }
  function tick(full) {
    if (!state.dev) return;
    var p = { deviceId: state.dev, limit: 60 }; if (!full && state.since) p.since = state.since;
    run('aethrionDeskFeed', p).then(function (r) {
      var ev = (r && r.events) || []; ev.forEach(learnMac);
      if (full) state.events = ev; else ev.forEach(function (e) { if (!state.events.some(function (x) { return x.id === e.id; })) { state.events.push(e); if (e.type === 'ok' || e.type === 'err' || e.type === 'ask') toast(e.text.slice(0, 140)); if ((e.type === 'ok') && w.navigator.vibrate) try { w.navigator.vibrate(60); } catch (_) {} } });
      if (state.events.length) state.since = state.events[state.events.length - 1].at || state.since;
      state.devices = (r && r.devices) || state.devices; setDevBar();
      var f = $('feed'); if (f) { f.innerHTML = feedHtml(); f.scrollTop = f.scrollHeight; }
      askBar();
    }).catch(function (e) { if (/oturum|login|session|invalid/i.test(String(e && e.message))) { stopTimer(); loginView('Oturum süresi doldu; tekrar giriş yap.'); } });
  }
  function stopTimer() { if (timer) { w.clearInterval(timer); timer = null; } liveStopLocal(); }
  /* ---------- canlı ekran ---------- */
  var liveTimer = null, liveBusy = false, liveMiss = 0;
  function liveSt(t) { var e = $('liveSt'); if (e) e.innerHTML = '<small>' + esc(t) + '</small>'; }
  function liveStopLocal() { if (liveTimer) { w.clearInterval(liveTimer); liveTimer = null; } liveBusy = false; }
  function livePoll(action) {
    if (liveBusy || !state.dev) return; liveBusy = true;
    run('aethrionDeskLive', { deviceId: state.dev, action: action || 'get' }).then(function (r) {
      liveBusy = false; var img = $('liveImg'); if (!img) { liveStopLocal(); return; }
      if (r && r.frame) { liveMiss = 0; img.style.display = 'block'; img.src = 'data:image/jpeg;base64,' + r.frame; liveSt(r.online === false ? 'PC çevrimdışı görünüyor.' : '🔴 Canlı (' + (r.w || '') + '×' + (r.h || '') + ')'); }
      else { liveMiss++; liveSt(liveMiss > 6 ? 'Görüntü gelmiyor: PC’de «Canlı ekran» izni kapalı olabilir (Uygulama ▸ İzinler) ya da ajan çevrimdışı.' : 'Görüntü bekleniyor…'); }
    }).catch(function (e) { liveBusy = false; liveSt((e && e.message) || 'Bağlanamadı.'); });
  }
  function liveStart() {
    if (!state.dev) { toast('Önce bir bilgisayar seç.'); return; }
    liveStopLocal(); liveMiss = 0; liveSt('Başlatılıyor…'); livePoll('start');
    liveTimer = w.setInterval(function () { if (!d.hidden) livePoll('get'); }, 1500);
  }
  function liveStop() {
    liveStopLocal(); var img = $('liveImg'); if (img) { img.style.display = 'none'; img.removeAttribute('src'); } liveSt('Kapalı.');
    if (state.dev) run('aethrionDeskLive', { deviceId: state.dev, action: 'stop' }).catch(function () {});
  }
  /* ---------- Göster modu + "Hey Aethrion" uyandırma ---------- */
  function wakeParse(text) {
    var m = String(text || '').match(/(?:^|\s)(?:hey|hay|hi|hei|ey|selam|merhaba)\s+(?:aethrion|aethrıon|ethrion|etrion|aetherion|jarvis|carvis|çarvis)\b[\s,.:!?-]*([\s\S]*)$/i);
    return m ? { woke: true, command: m[1].trim() } : { woke: false, command: '' };
  }
  w.AethrionKumandaWake = { parse: wakeParse };
  var wakeRec = null, wakeOn = false;
  function wakeSt(t) { var e = $('wakeSt'); if (e) e.innerHTML = '<small>' + esc(t) + '</small>'; var b = $('wakeTg'); if (b) { b.setAttribute('aria-pressed', wakeOn ? 'true' : 'false'); b.textContent = wakeOn ? '⏹ Uyandırma sözünü kapat' : '🎙 Uyandırma sözünü aç'; } }
  function wakeStop(msg) { wakeOn = false; var r = wakeRec; wakeRec = null; if (r) { try { r.onend = null; r.stop(); } catch (_) {} } wakeSt(msg || 'Kapalı.'); }
  function wakeStart() {
    var SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) { toast('Bu tarayıcı sürekli dinlemeyi desteklemiyor (Chrome/Safari dene).'); return; }
    if (!state.dev) { toast('Önce bir bilgisayar seç.'); return; }
    wakeOn = true;
    function boot() {
      if (!wakeOn) return;
      var r = new SR(); wakeRec = r; r.lang = 'tr-TR'; r.continuous = true; r.interimResults = false;
      r.onresult = function (ev) {
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          if (!ev.results[i].isFinal) continue;
          var p = wakeParse(ev.results[i][0].transcript);
          if (!p.woke) continue;
          if (p.command) { toast('🎙 ' + p.command); send(p.command); wakeSt('🔴 Dinliyor · son komut: ' + p.command.slice(0, 60)); }
          else { toast('Dinliyorum… komutunu söyle'); wakeSt('🔴 Dinliyor · «Hey Aethrion, …» diye devam et'); }
        }
      };
      r.onerror = function (e) { if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) wakeStop('Mikrofon izni verilmedi.'); };
      r.onend = function () { if (wakeOn) w.setTimeout(boot, 300); };
      try { r.start(); wakeSt('🔴 Dinliyor · «Hey Aethrion, …» de'); } catch (_) { wakeStop('Mikrofon başlatılamadı.'); }
    }
    boot();
  }
  function pointGo() {
    var img = $('liveImg'), q = $('ptQ'), src = img && img.getAttribute('src') || '';
    if (!img || img.style.display === 'none' || src.indexOf('data:image/jpeg;base64,') !== 0) { toast('Önce «İzlemeyi başlat» ile canlı ekranı aç.'); return; }
    if (!w.AethrionPoint) { toast('Göster modu yüklenemedi.'); return; }
    var nw = img.naturalWidth || 1024, nh = img.naturalHeight || 576, btn = $('ptGo'); if (btn) btn.disabled = true;
    w.AethrionPoint.ask(src.split(',')[1], nw, nh, q && q.value.trim(), run).then(function (res) { w.AethrionPoint.draw(img, res); w.AethrionPoint.speak(res && res.say); })
      .catch(function (e) { toast((e && e.message) || 'Gösterilemedi.'); }).then(function () { if (btn) btn.disabled = false; });
  }
  /* ---------- telefondan onay ---------- */
  function askBar() {
    var bar = $('askBar'); if (!bar) return;
    var ev = state.events.filter(function (e) { return e.deviceId === state.dev; }), last = null;
    for (var i = ev.length - 1; i >= 0; i--) { if (ev[i].type === 'ask' && /^ONAY GEREKİYOR/.test(ev[i].text)) { last = ev[i]; break; } if (ev[i].type === 'user' || ev[i].type === 'ok' || ev[i].type === 'err') break; }
    var fresh = last && last.at && (Date.now() - new Date(last.at).getTime()) < 130000;
    bar.style.display = fresh ? '' : 'none';
    if (fresh) { $('askTx').textContent = last.text.replace(/^ONAY GEREKİYOR:\s*/, ''); }
  }
  function answer(t) { if (!state.dev) return; run('aethrionDeskSend', { deviceId: state.dev, kind: 'cmd', text: t }).then(function () { toast('➡ ' + t); var b = $('askBar'); if (b) b.style.display = 'none'; }).catch(function (e) { toast((e && e.message) || 'Gönderilemedi.'); }); }
  function listen() {
    var SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) { toast('Bu tarayıcı sesi yazıya çevirmiyor; yazarak komut ver.'); return; }
    if (rec) { try { rec.stop(); } catch (_) {} return; }
    rec = new SR(); rec.lang = 'tr-TR'; rec.interimResults = true; rec.maxAlternatives = 1; var final = '';
    var mic = $('mic'); mic && mic.classList.add('live');
    rec.onresult = function (e) { var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final = t; } var b = $('tx'); if (b) b.value = t; };
    rec.onend = function () { rec = null; mic && mic.classList.remove('live'); var b = $('tx'); if (final && b && b.value.trim()) send(b.value); };
    rec.onerror = function () { rec = null; mic && mic.classList.remove('live'); toast('Mikrofon izni gerekli veya ses alınamadı.'); };
    try { rec.start(); } catch (_) { rec = null; mic && mic.classList.remove('live'); }
  }
  function bind() {
    $('send').onclick = function () { send($('tx').value); }; $('stop').onclick = function () { send('dur'); }; $('mic').onclick = listen;
    $('tx').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('tx').value); } };
    d.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { send(b.getAttribute('data-q')); }; });
    var relaySelect = $('relayDev'); if (relaySelect) relaySelect.onchange = function () { state.relay = this.value; };
    var wk = $('wake'); if (wk) wk.onclick = wake;
    var po = $('pcOpen'); if (po) po.onclick = pcOpen;
    if (w.AethrionTools) { var fh = $('factHost'), bh = $('bookHost'); if (fh) w.AethrionTools.mountFact(fh, run); if (bh) w.AethrionTools.mountBooks(bh, run); }
    var pg = $('ptGo'); if (pg) pg.onclick = pointGo; var wt = $('wakeTg'); if (wt) { wt.onclick = function () { wakeOn ? wakeStop() : wakeStart(); }; wakeSt(wakeOn ? '🔴 Dinliyor · «Hey Aethrion, …» de' : 'Kapalı.'); }
    var lg = $('liveGo'); if (lg) lg.onclick = liveStart; var ls = $('liveStop'); if (ls) ls.onclick = liveStop;
    var ay = $('askYes'); if (ay) ay.onclick = function () { answer('evet'); }; var an = $('askNo'); if (an) an.onclick = function () { answer('hayır'); }; var aa = $('askAll'); if (aa) aa.onclick = function () { answer('hepsi'); };
    var rw = $('routerWake'); if (rw) rw.onclick = function () {
      var tgt = state.devices.filter(function (x) { return x.id === state.dev; })[0];
      if (!tgt) { toast('Önce uyandırılacak bilgisayarı seç.'); return; }
      routerWakeGuide(tgt, true);
    };
    $('add').onclick = function () { stopTimer(); pairView(); scan(); };
    $('del').onclick = function () { var cur = state.devices.filter(function (x) { return x.id === state.dev; })[0]; if (!cur || !w.confirm('“' + cur.label + '” hesaptan kaldırılsın mı?')) return; run('aethrionDeskRevoke', { id: cur.id }).then(function () { state.dev = ''; toast('Kaldırıldı.'); return home(); }, function (e) { toast((e && e.message) || 'Kaldırılamadı.'); }); };
  }

  function boot() {
    if (!w.Parse) { view('<section class="card"><h2>Bağlantı yok</h2><p class="mut">Uygulama bileşeni yüklenemedi. İnternetini kontrol edip yenile.</p></section>'); return; }
    w.Parse.initialize('Dr9SODgMburZ54QvC8RnIHc9dbjreozBbKLOpMjX', 'dCXRvnEcCcOFvpzVDAV9AAJnYvdrqaP1JFRkJzvv'); w.Parse.serverURL = 'https://parseapi.back4app.com/';
    try { state.dev = w.localStorage.getItem('aethrion_kumanda_dev') || ''; } catch (_) {}
    $('dev').onchange = function () { state.dev = this.value; state.since = ''; state.events = []; try { w.localStorage.setItem('aethrion_kumanda_dev', state.dev); } catch (_) {} home(); };
    $('out').onclick = function () { stopTimer(); w.Parse.User.logOut().then(function () { setDevBar(); loginView(); }, function () { loginView(); }); };
    d.addEventListener('visibilitychange', function () { if (!d.hidden && $('feed')) tick(false); });
    if (me()) { me().fetch().then(afterLogin, function () { w.Parse.User.logOut().catch(function () {}).then(function () { loginView('Oturum süresi doldu; tekrar giriş yap.'); }); }); } else loginView();
  }
  w.AethrionKumanda = { plan: plan, normCode: normCode };
  if (d.getElementById('app')) { if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot(); }
})(window, document);
