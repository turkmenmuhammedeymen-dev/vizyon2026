/* AETHRION JARVIS — sürekli dinleme, akıcı ses, QR ile telefon eşleştirme ve telefon kumandası.
   Mikrofon yalnızca "Aktif et" ile açılır, "Kapat" düğmesi veya "kapat" komutuyla kapanır; açıkken ekranda göstergesi vardır. */
(function (w, d) {
  'use strict';
  if (w.__aethrionJarvisLive) return;
  w.__aethrionJarvisLive = true;
  var SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  function $(id) { return d.getElementById(id); }
  function el(tag, cls, html) { var n = d.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lang() { var s = $('aeJvLanguage'); return (s && s.value) || 'tr-TR'; }
  function user() { try { return w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current(); } catch (_) { return null; } }
  function isInvalidSession(e) {
    return Number(e && e.code) === 209 || /invalid session token/i.test(String((e && e.message) || e || ''));
  }
  // Always bind JARVIS pairing calls to the currently signed-in browser user.
  // Do not log the user out or open the global auth modal on a single 209 response:
  // desktop-agent authentication must never force a second browser login.
  async function run(fn, p) {
    var current = user();
    if (!current || typeof current.getSessionToken !== 'function' || !current.getSessionToken()) {
      throw new Error('AETHRION web oturumu bulunamadı. Site hesabının açık olduğundan emin olun.');
    }
    var token = current.getSessionToken();
    try {
      return await w.Parse.Cloud.run(fn, p || {}, { sessionToken: token });
    } catch (e) {
      if (!isInvalidSession(e)) throw e;

      // Re-read Parse's persisted current user once in case the SDK refreshed its
      // in-memory user object while another tab completed a legitimate login.
      var refreshed = null;
      try {
        if (w.Parse.User && typeof w.Parse.User.currentAsync === 'function') {
          refreshed = await w.Parse.User.currentAsync();
        } else if (w.Parse.User && typeof w.Parse.User.current === 'function') {
          refreshed = w.Parse.User.current();
        }
      } catch (_) {}
      var refreshedToken = refreshed && typeof refreshed.getSessionToken === 'function'
        ? refreshed.getSessionToken() : null;
      if (refreshedToken && refreshedToken !== token) {
        return await w.Parse.Cloud.run(fn, p || {}, { sessionToken: refreshedToken });
      }

      // Preserve the user's signed-in state. A revoked token is a server/session
      // problem; clearing Parse.User.current() here creates the misleading login loop.
      throw new Error('Sunucu mevcut AETHRION oturumunu reddetti (209). Tarayıcı oturumu korunuyor; eşleştirme isteği tamamlanamadı.');
    }
  }
  function safeMsg(e) { return String((e && e.message) || e || 'Hata').slice(0, 160); }
  var css = d.createElement('link'); css.rel = 'stylesheet'; css.href = './aethrion-jarvis-live.css?v=20261108-live1'; d.head.appendChild(css);

  /* ---------- 1) Akıcı ses: en iyi sesi seç, cümlelere böl ---------- */
  var SS = w.speechSynthesis, voiceKey = 'aeLvVoiceName';
  function savedVoice() { try { return w.localStorage.getItem(voiceKey) || ''; } catch (_) { return ''; } }
  function score(v, l) {
    var b = l.slice(0, 2).toLowerCase(), s = 0, vl = String(v.lang || '').toLowerCase().replace('_', '-');
    if (vl.indexOf(b) !== 0) return -1;
    if (vl === l.toLowerCase()) s += 20;
    if (/neural|natural|online/i.test(v.name)) s += 40;
    if (/enhanced|premium/i.test(v.name)) s += 30;
    if (/google/i.test(v.name)) s += 25;
    if (/microsoft/i.test(v.name)) s += 20;
    if (!v.localService) s += 5;
    return s + 1;
  }
  function pickVoice(l) {
    if (!SS) return null;
    var vs = SS.getVoices() || [], name = savedVoice();
    if (name) { var f = vs.filter(function (v) { return v.name === name; })[0]; if (f) return f; }
    var best = null, bs = 0; vs.forEach(function (v) { var s = score(v, l); if (s > bs) { bs = s; best = v; } });
    return best;
  }
  function clean(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' kod bloğu ').replace(/`([^`]*)`/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' bağlantı ').replace(/[*_#>~|]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function chunks(t) {
    var out = [], parts = t.match(/[^.!?…\n]+[.!?…]*/g) || [t], cur = '';
    parts.forEach(function (p) { p = p.trim(); if (!p) return; if ((cur + ' ' + p).length > 170) { if (cur) out.push(cur); cur = p; while (cur.length > 220) { var i = cur.lastIndexOf(' ', 200); if (i < 40) i = 200; out.push(cur.slice(0, i)); cur = cur.slice(i).trim(); } } else cur = cur ? cur + ' ' + p : p; });
    if (cur) out.push(cur); return out;
  }
  if (SS && w.SpeechSynthesisUtterance && !SS.__aeLv) {
    var origSpeak = w.SpeechSynthesis.prototype.speak;
    w.SpeechSynthesis.prototype.speak = function (u) {
      if (!u || u.__aeLv) return origSpeak.call(this, u);
      var self = this, parts = chunks(clean(u.text));
      if (!parts.length) { if (typeof u.onend === 'function') u.onend(); return; }
      var v = pickVoice(u.lang || lang());
      parts.forEach(function (c, i) {
        var n = new w.SpeechSynthesisUtterance(c); n.__aeLv = true; n.lang = u.lang || lang(); if (v) n.voice = v;
        n.rate = 1.02; n.pitch = 1; n.volume = u.volume == null ? 1 : u.volume;
        if (i === 0) n.onstart = u.onstart; if (i === parts.length - 1) n.onend = u.onend; n.onerror = u.onerror;
        origSpeak.call(self, n);
      });
    };
    SS.__aeLv = true;
  }

  /* ---------- 2) Panel çubuğu ---------- */
  var live = { on: false, rec: null, queue: [], timer: null, pump: null };
  function setState(t) { var s = $('aeLvState'); if (s) s.textContent = t; }
  function setBar(on) { var b = $('aeLvBar'), bt = $('aeLvLive'); if (b) b.classList.toggle('is-live', on); if (bt) { bt.setAttribute('aria-pressed', String(on)); bt.textContent = on ? '⏹ Kapat' : '🎙️ Aktif et'; } }
  function fillVoices() {
    var sel = $('aeLvVoice'); if (!sel || !SS) return;
    var l = lang(), vs = (SS.getVoices() || []).filter(function (v) { return score(v, l) > 0; }).sort(function (a, b) { return score(b, l) - score(a, l); });
    sel.innerHTML = '<option value="">Ses: otomatik (en doğal)</option>' + vs.map(function (v) { return '<option value="' + esc(v.name) + '">' + esc(v.name) + '</option>'; }).join('');
    sel.value = savedVoice();
  }
  function mountBar() {
    var status = $('aeJvStatus'); if (!status || $('aeLvBar')) return !!$('aeLvBar');
    var bar = el('div', 'ae-lv-bar'); bar.id = 'aeLvBar';
    bar.innerHTML = '<span class="ae-lv-dot" aria-hidden="true"></span><button id="aeLvLive" type="button" aria-pressed="false" title="Kapat diyene veya düğmeye basana kadar sürekli dinler">🎙️ Aktif et</button>' +
      '<button id="aeLvPair" type="button" title="Telefonu QR ile eşleştir">📱 Telefon</button><button id="aeLvShow" type="button" title="Ekranını paylaş; yapay zekâ nereye dokunacağını/tıklayacağını işaretlesin (tıklamaz)">👆 Göster</button><button id="aeLvFact" type="button" title="Haberi/iddiayı kaynaklarla doğrula">🕵 Doğrula</button><button id="aeLvBooks" type="button" title="Kitap rafını kamerayla tara">📚 Kitaplık</button><button id="aeLvDesk" type="button" title="Bilgisayarını masaüstü ajanıyla yönet">🖥️ Masaüstü</button><select id="aeLvVoice" aria-label="Ses seçimi"></select><span id="aeLvState" class="ae-lv-state" role="status" aria-live="polite">Mikrofon kapalı.</span>';
    status.parentNode.insertBefore(bar, status);
    $('aeLvLive').addEventListener('click', function () { live.on ? stopLive('Mikrofon kapatıldı.') : startLive(); });
    $('aeLvPair').addEventListener('click', openPair);
    $('aeLvDesk').addEventListener('click', openDesk);
    $('aeLvFact').addEventListener('click', function () { if (w.AethrionTools) w.AethrionTools.openModal('fact'); });
    $('aeLvBooks').addEventListener('click', function () { if (w.AethrionTools) w.AethrionTools.openModal('books'); });
    $('aeLvShow').addEventListener('click', function () { if (typeof w.aethrionShowOnScreen === 'function') w.aethrionShowOnScreen(); else w.alert('Göster modu yüklenemedi; sayfayı yenile.'); });
    $('aeLvVoice').addEventListener('change', function () { try { w.localStorage.setItem(voiceKey, this.value); } catch (_) {} });
    var lg = $('aeJvLanguage'); if (lg) lg.addEventListener('change', fillVoices);
    fillVoices(); if (SS) SS.addEventListener && SS.addEventListener('voiceschanged', fillVoices);
    var notice = $('aeJvNotice'); if (notice) notice.textContent = 'Mikrofon yalnızca "Aktif et" düğmesine bastığında açılır; açıkken yeşil gösterge yanar. "Kapat" diyerek veya düğmeyle kapatırsın.';
    return true;
  }

  /* ---------- 3) Sürekli dinleme ---------- */
  function sendBusy() { var b = $('aeJvSend'); return !!(b && b.disabled); }
  function enqueue(text, meta) { live.queue.push({ text: text, meta: meta || null }); startPump(); }
  var onDispatch = null;
  function startPump() {
    if (live.pump) return;
    live.pump = w.setInterval(function () {
      if (!live.queue.length) { if (!live.on && !pairState.code) { w.clearInterval(live.pump); live.pump = null; } return; }
      if (sendBusy() || (SS && SS.speaking)) return;
      var item = live.queue.shift(), input = $('aeJvInput'), form = $('aeJvForm');
      if (!input || !form) return;
      if (item.meta && onDispatch) onDispatch(item.meta);
      input.value = item.text;
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }, 350);
  }
  function norm(t) { return String(t || '').toLocaleLowerCase('tr-TR').replace(/[.,!?]/g, '').trim(); }
  function handleSpeech(raw) {
    var t = norm(raw); if (!t) return;
    if (/^(jarvis |aethrion )?(dinlemeyi |mikrofonu |sesi )?(kapat|kapan)$/.test(t) || /^(dinlemeyi )?bitir$/.test(t)) { stopLive('"Kapat" komutuyla mikrofon kapatıldı.'); return; }
    if (/^(sustur|sus|sessiz ol)$/.test(t)) { if (SS) SS.cancel(); return; }
    setState('Duyuldu: ' + raw.slice(0, 60)); enqueue(raw.trim());
  }
  function runRec() {
    if (!live.on || live.rec) return;
    var r = new SR(); r.lang = lang(); r.continuous = true; r.interimResults = true;
    r.onresult = function (e) {
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var res = e.results[i], tr = res[0] && res[0].transcript || '';
        if (res.isFinal) handleSpeech(tr); else setState('… ' + tr.slice(-60));
      }
    };
    r.onerror = function (e) {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') stopLive('Mikrofon izni verilmedi. Tarayıcı ayarından izin ver.');
      else if (e.error === 'audio-capture') stopLive('Mikrofon bulunamadı.');
      else if (e.error === 'network') setState('Ses tanıma ağı kesildi, yeniden deniyorum…');
    };
    r.onend = function () { live.rec = null; if (live.on) w.setTimeout(runRec, 300); };
    live.rec = r; try { r.start(); setState('Dinliyorum… ("kapat" diyerek durdur)'); } catch (_) { live.rec = null; }
  }
  function startLive() {
    if (!SR) { setState('Bu tarayıcı ses tanımayı desteklemiyor. Chrome veya Edge kullan ya da yaz.'); return; }
    if (!w.isSecureContext) { setState('Mikrofon için güvenli (https) bağlantı gerekir.'); return; }
    var auto = $('aeJvAutoSpeak'); if (auto && !auto.checked) { auto.checked = true; auto.dispatchEvent(new Event('change')); }
    live.on = true; setBar(true); runRec();
    live.timer = w.setInterval(function () { /* yankıyı önlemek için konuşurken tanımayı duraklat */
      if (!live.on) return;
      if (SS && SS.speaking && live.rec) { var r = live.rec; live.rec = null; r.onend = null; try { r.abort(); } catch (_) {} setState('AETHRION konuşuyor…'); }
      else if (!(SS && SS.speaking) && !live.rec) runRec();
    }, 300);
  }
  function stopLive(msg) {
    live.on = false; w.clearInterval(live.timer); live.timer = null;
    if (live.rec) { var r = live.rec; live.rec = null; r.onend = null; try { r.abort(); } catch (_) {} }
    setBar(false); setState(msg || 'Mikrofon kapalı.');
  }
  w.addEventListener('pagehide', function () { stopLive(); });
  d.addEventListener('click', function (e) { if (e.target && e.target.id === 'aeJvClose') stopLive(); });

  /* ---------- 4) PC tarafı: eşleştirme penceresi ---------- */
  var pairState = { code: '', paired: false, poll: null, awaiting: [] };
  function modal(id) { var m = $(id); if (m) return m; m = el('div', 'ae-lv-modal'); m.id = id; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); d.body.appendChild(m); return m; }
  function pairUrl(code) { return w.location.origin + '/?pair=' + encodeURIComponent(code); }
  async function openPair() {
    if (!user()) { setState('Önce giriş yap.'); if (typeof w.openAuthModal === 'function') w.openAuthModal('login'); return; }
    var m = modal('aeLvPairModal'); m.classList.add('open');
    m.innerHTML = '<div class="ae-lv-card"><h3>📱 Telefon eşleştir</h3><p>Hazırlanıyor…</p></div>';
    try {
      var r = await run('aethrionPairCreate'); pairState.code = r.code; pairState.paired = false;
      var qr = ''; try { qr = w.AethrionQR.svg(pairUrl(r.code), 220); } catch (_) {}
      m.innerHTML = '<div class="ae-lv-card"><h3>📱 Telefon eşleştir</h3><p>Telefonunla QR kodu okut. Telefonda <b>aynı hesapla</b> giriş yapman gerekir.</p><div class="ae-lv-qr">' + qr + '</div>' +
        '<p>QR çalışmazsa telefonda <b>' + esc(w.location.host) + '</b> adresini aç, giriş yap ve kodu yaz:</p><div class="ae-lv-code">' + esc(r.code) + '</div>' +
        '<p id="aeLvPairInfo">Telefon bekleniyor… (10 dakika geçerli)</p><button type="button" id="aeLvPairClose">Kapat</button><button type="button" id="aeLvPairStop">Bağlantıyı kes</button></div>';
      $('aeLvPairClose').onclick = function () { m.classList.remove('open'); };
      $('aeLvPairStop').onclick = closePair;
      startPull();
    } catch (e) { m.innerHTML = '<div class="ae-lv-card"><h3>Eşleştirme başlatılamadı</h3><p>' + esc(safeMsg(e)) + '</p><button type="button" id="aeLvPairClose">Kapat</button></div>'; $('aeLvPairClose').onclick = function () { m.classList.remove('open'); }; }
  }
  async function closePair() {
    var c = pairState.code; w.clearInterval(pairState.poll); pairState.poll = null; pairState.code = ''; pairState.paired = false; pairState.awaiting = [];
    var m = $('aeLvPairModal'); if (m) m.classList.remove('open'); setState('Telefon bağlantısı kesildi.');
    try { if (c) await run('aethrionPairClose', { code: c }); } catch (_) {}
  }
  function startPull() {
    w.clearInterval(pairState.poll);
    pairState.poll = w.setInterval(async function () {
      if (!pairState.code) return;
      try {
        var r = await run('aethrionPairPull', { code: pairState.code });
        if (r.paired && !pairState.paired) { pairState.paired = true; var i = $('aeLvPairInfo'); if (i) i.textContent = '✅ Eşleşti: ' + (r.label || 'Telefon'); setState('📱 ' + (r.label || 'Telefon') + ' bağlı'); var m = $('aeLvPairModal'); w.setTimeout(function () { if (m) m.classList.remove('open'); }, 1200); }
        (r.commands || []).forEach(function (c) { enqueue(String(c.text || '').slice(0, 1000), { id: c.id }); });
      } catch (e) { var msg = safeMsg(e); if (/süresi doldu|bulunamadı/i.test(msg)) { w.clearInterval(pairState.poll); pairState.code = ''; setState('Telefon eşleştirmesi sona erdi.'); } }
    }, 1500);
    startPump();
  }
  onDispatch = function (meta) { pairState.awaiting.push(meta.id); };
  var msgObserver = null;
  function observeReplies() {
    var list = $('aeJvMessages'); if (!list || msgObserver) return;
    msgObserver = new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && n.classList.contains('ae-jv-assistant') && pairState.awaiting.length && pairState.code) {
          var body = n.querySelector('.ae-jv-body'), forId = pairState.awaiting.shift();
          run('aethrionPairReply', { code: pairState.code, forId: forId, text: body ? body.textContent : '' }).catch(function () {});
        }
      }); });
    });
    msgObserver.observe(list, { childList: true });
  }


  /* ---------- 4b) Masaüstü ajanı paneli (site = kumanda, ajan = bilgisayarındaki program) ---------- */
  var desk = { code: '', timer: null, after: 0, paired: false };
  async function openDesk() {
    if (!user()) { setState('Önce giriş yap.'); if (typeof w.openAuthModal === 'function') w.openAuthModal('login'); return; }
    var m = modal('aeLvDeskModal'); m.classList.add('open');
    m.innerHTML = '<div class="ae-lv-card"><h3>🖥️ Masaüstü ajanı</h3><p>Hazırlanıyor…</p></div>';
    try {
      var r = await run('aethrionPairCreate'); desk.code = r.code; desk.after = 0; desk.paired = false;
      m.innerHTML = '<div class="ae-lv-card"><h3>🖥️ Masaüstü ajanı</h3><p>Ajan yüklü değilse <a href="./aethrion-desktop.html" target="_blank" rel="noopener" style="color:#c1ece6">indirme sayfasından</a> indir. Ajanı başlatınca bu kodu yaz:</p>' +
        '<div class="ae-lv-code">' + esc(r.code) + '</div><p id="aeLvDeskInfo">Ajan bekleniyor… (10 dakika geçerli)</p>' +
        '<div id="aeLvDeskCtl" hidden><div class="ae-lv-log" id="aeLvDeskLog" aria-live="polite"></div><textarea id="aeLvDeskText" maxlength="1000" placeholder="Komut: ping, bilgi, ac https://…, ekran, eposta a@b.com | Konu | Mesaj, takvim Başlık | 2026-11-10 14:30 | 45…"></textarea>' +
        '<div><button class="pri" type="button" id="aeLvDeskSend">Gönder</button><button type="button" class="aeLvDk">bilgi</button><button type="button" class="aeLvDk">ekran</button><button type="button" class="aeLvDk">dosyalar</button></div></div>' +
        '<div><button type="button" id="aeLvDeskClose">Kapat</button><button type="button" id="aeLvDeskStop">Bağlantıyı kes</button></div></div>';
      $('aeLvDeskClose').onclick = function () { m.classList.remove('open'); };
      $('aeLvDeskStop').onclick = async function () { w.clearInterval(desk.timer); var c = desk.code; desk.code = ''; m.classList.remove('open'); try { await run('aethrionPairClose', { code: c }); } catch (_) {} };
      function dlog(cls, t) { var l = $('aeLvDeskLog'); if (!l) return; var x = el('div', cls); x.textContent = t; l.appendChild(x); l.scrollTop = l.scrollHeight; }
      async function sendCmd(t) { t = String(t || '').trim(); if (!t) return; dlog('me', t); $('aeLvDeskText').value = ''; try { await run('aethrionPairSend', { code: desk.code, text: t }); dlog('', '⏳ Bilgisayarında onay bekleniyor…'); } catch (e) { dlog('', '⚠️ ' + safeMsg(e)); } }
      $('aeLvDeskSend').onclick = function () { sendCmd($('aeLvDeskText').value); };
      m.querySelectorAll('.aeLvDk').forEach(function (b) { b.onclick = function () { sendCmd(b.textContent); }; });
      w.clearInterval(desk.timer);
      desk.timer = w.setInterval(async function () {
        if (!desk.code) return;
        try {
          if (!desk.paired) { var st = await run('aethrionPairStatus', { code: desk.code }); if (st.paired) { desk.paired = true; $('aeLvDeskInfo').textContent = '✅ Bağlı: ' + (st.label || 'Masaüstü'); $('aeLvDeskCtl').hidden = false; } return; }
          var pr = await run('aethrionPairPoll', { code: desk.code, after: desk.after });
          (pr.replies || []).forEach(function (x) { desk.after = Math.max(desk.after, x.id); dlog('', x.text); });
        } catch (e) { if (/süresi doldu|bulunamadı/i.test(safeMsg(e))) { w.clearInterval(desk.timer); var i = $('aeLvDeskInfo'); if (i) i.textContent = 'Eşleştirme sona erdi. Yeniden başlat.'; } }
      }, 1500);
    } catch (e) { m.innerHTML = '<div class="ae-lv-card"><h3>Başlatılamadı</h3><p>' + esc(safeMsg(e)) + '</p><button type="button" id="aeLvDeskClose">Kapat</button></div>'; $('aeLvDeskClose').onclick = function () { m.classList.remove('open'); }; }
  }

  /* ---------- 5) Telefon tarafı: ?pair=KOD ---------- */
  function phoneMode(code) {
    var m = modal('aeLvPhone'); m.classList.add('open'); var after = 0, ready = false, timer = null;
    function shell(inner) { m.innerHTML = '<div class="ae-lv-card">' + inner + '</div>'; }
    function needLogin() {
      shell('<h3>📱 AETHRION kumanda</h3><p>Eşleştirme için PC\'deki hesapla aynı hesaba giriş yap.</p><button class="pri" type="button" id="aeLvPhLogin">Giriş yap</button>');
      $('aeLvPhLogin').onclick = function () { if (typeof w.openAuthModal === 'function') { m.classList.remove('open'); w.openAuthModal('login'); } };
    }
    async function claim() {
      shell('<h3>📱 Eşleşiyor…</h3><p>Kod: <b>' + esc(code) + '</b></p>');
      try {
        var ua = /iphone/i.test(navigator.userAgent) ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android telefon' : 'Telefon';
        await run('aethrionPairClaim', { code: code, label: ua }); ready = true; ui();
      } catch (e) { shell('<h3>Eşleşme olmadı</h3><p>' + esc(safeMsg(e)) + '</p><p>PC\'de yeni QR üretip tekrar dene.</p>'); }
    }
    function log(cls, t) { var l = $('aeLvPhLog'); if (!l) return; var x = el('div', cls); x.textContent = t; l.appendChild(x); l.scrollTop = l.scrollHeight; }
    function ui() {
      shell('<h3>✅ PC ile bağlı</h3><p>Yazdığın komut bilgisayardaki JARVIS\'e gider, yanıt burada görünür.</p><div class="ae-lv-log" id="aeLvPhLog" aria-live="polite"></div>' +
        '<textarea id="aeLvPhText" maxlength="1000" placeholder="Komut veya soru yaz…"></textarea><div><button class="pri" type="button" id="aeLvPhSend">Gönder</button>' + (SR ? '<button type="button" id="aeLvPhMic">🎙️ Konuş</button>' : '') + '<button type="button" id="aeLvPhEnd">Bağlantıyı kes</button></div>' +
        '<div>' + ['Saat kaç?', '5 dakika sayaç kur', 'Bugün ne yapmalıyım?'].map(function (t) { return '<button type="button" class="aeLvChip">' + esc(t) + '</button>'; }).join('') + '</div>');
      async function send(t) {
        t = String(t || '').trim(); if (!t) return; log('me', t); $('aeLvPhText').value = '';
        try { await run('aethrionPairSend', { code: code, text: t }); } catch (e) { log('', '⚠️ ' + safeMsg(e)); }
      }
      $('aeLvPhSend').onclick = function () { send($('aeLvPhText').value); };
      m.querySelectorAll('.aeLvChip').forEach(function (b) { b.onclick = function () { send(b.textContent); }; });
      $('aeLvPhEnd').onclick = async function () { w.clearInterval(timer); try { await run('aethrionPairClose', { code: code }); } catch (_) {} shell('<h3>Bağlantı kesildi</h3>'); };
      var mic = $('aeLvPhMic'); if (mic) mic.onclick = function () { var r = new SR(); r.lang = 'tr-TR'; r.interimResults = false; r.onresult = function (e) { send(e.results[0][0].transcript); }; r.onerror = function () { log('', '⚠️ Mikrofon kullanılamadı.'); }; try { r.start(); } catch (_) {} };
      timer = w.setInterval(async function () {
        try { var r = await run('aethrionPairPoll', { code: code, after: after }); (r.replies || []).forEach(function (x) { after = Math.max(after, x.id); log('', x.text); }); }
        catch (e) { if (/süresi doldu|bulunamadı/i.test(safeMsg(e))) { w.clearInterval(timer); log('', 'Eşleştirme sona erdi.'); } }
      }, 1500);
    }
    function go() { if (!user()) { needLogin(); return false; } if (!ready) claim(); return true; }
    if (!go()) { var t = w.setInterval(function () { if (user()) { w.clearInterval(t); go(); } }, 1000); }
  }

  /* ---------- başlat ---------- */
  var tries = 0, mt = w.setInterval(function () { tries++; if (mountBar()) { observeReplies(); } if (tries > 120 || ($('aeLvBar') && msgObserver)) w.clearInterval(mt); }, 500);
  w.__aethrionOpenPair = openPair;
  w.__aethrionOpenDesk = openDesk;
  var m = /[?&]pair=([A-Za-z0-9-]{8,12})/.exec(w.location.search);
  if (m) w.setTimeout(function () { phoneMode(m[1]); }, 1500);
})(window, document);
