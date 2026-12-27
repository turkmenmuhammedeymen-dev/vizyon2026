/* AETHRION Göster modu: yapay zekâ ekranda NEREYE dokunulacağını/tıklanacağını işaretler (tıklamaz).
   - Telefon Kumanda: PC canlı karesi üzerinde halka çizer.
   - Site JARVIS: kullanıcının paylaştığı ekranın tek karesini analiz edip halka çizer.
   Ekran yalnızca kullanıcı düğmeye bastığında ve tarayıcı izin verdiğinde, tek kare olarak alınır. */
(function (w, d) {
  'use strict';
  if (w.AethrionPoint) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() {
    if (d.getElementById('aePointCss')) return;
    var st = d.createElement('style'); st.id = 'aePointCss';
    st.textContent = '.ae-pt-wrap{position:relative;display:block;width:100%}.ae-pt-ring{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border:4px solid #1fe0a1;border-radius:50%;box-shadow:0 0 0 2px #07090c,0 0 18px #1fe0a1;pointer-events:none;animation:aePt 1s ease-in-out infinite}@keyframes aePt{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.35);opacity:.55}}.ae-pt-say{margin:8px 0 0;padding:10px 12px;border-radius:10px;background:rgba(31,224,161,.12);border:1px solid rgba(31,224,161,.4);color:#e6fff6;font-size:14px}@media(prefers-reduced-motion:reduce){.ae-pt-ring{animation:none}}';
    d.head.appendChild(st);
  }
  /* Halkayı img üzerine çizer. res: {found,x,y (0..1),say}. */
  function draw(img, res) {
    css();
    var wrap = img.parentNode;
    if (!wrap.classList || !wrap.classList.contains('ae-pt-wrap')) {
      wrap = d.createElement('div'); wrap.className = 'ae-pt-wrap';
      img.parentNode.insertBefore(wrap, img); wrap.appendChild(img);
    }
    clear(img);
    if (res && res.found) {
      var ring = d.createElement('div'); ring.className = 'ae-pt-ring';
      ring.style.left = (Math.max(0, Math.min(1, res.x)) * 100) + '%'; ring.style.top = (Math.max(0, Math.min(1, res.y)) * 100) + '%';
      wrap.appendChild(ring);
    }
    var say = d.createElement('div'); say.className = 'ae-pt-say'; say.setAttribute('role', 'status');
    say.textContent = (res && res.say) || (res && res.found ? 'Buraya dokun.' : 'Gösterilecek bir öğe bulunamadı.');
    wrap.parentNode.insertBefore(say, wrap.nextSibling);
    return wrap;
  }
  function clear(img) {
    var wrap = img.parentNode; if (!wrap) return;
    var r = wrap.querySelectorAll ? wrap.querySelectorAll('.ae-pt-ring') : []; for (var i = 0; i < r.length; i++) r[i].remove();
    var n = wrap.nextSibling; if (n && n.classList && n.classList.contains('ae-pt-say')) n.remove();
  }
  function speak(text) {
    try { if (!w.speechSynthesis || !text) return; var u = new w.SpeechSynthesisUtterance(String(text)); u.lang = 'tr-TR'; w.speechSynthesis.cancel(); w.speechSynthesis.speak(u); } catch (_) {}
  }
  function cloud(fn, params) {
    var cur = w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current();
    var tok = cur && cur.getSessionToken && cur.getSessionToken();
    if (!tok) return Promise.reject(new Error('Önce AETHRION hesabına giriş yap.'));
    return w.Parse.Cloud.run(fn, params, { sessionToken: tok });
  }
  /* Görüntü base64 (JPEG) + boyut + soru → sunucudan işaret. */
  function ask(b64, width, height, question, runner) {
    var params = { imageBase64: b64, width: width, height: height, question: question || '' };
    return runner ? runner('aethrionScreenPoint', params) : cloud('aethrionScreenPoint', params);
  }
  /* Site JARVIS: ekranı tek kare paylaştır, işaretle, modal'da göster. */
  async function showOnScreen(question) {
    css();
    var md = w.navigator && w.navigator.mediaDevices;
    if (!md || typeof md.getDisplayMedia !== 'function') { alert('Bu tarayıcı ekran paylaşımını desteklemiyor.'); return false; }
    var q = question || (w.prompt ? w.prompt('Ne yapmak istiyorsun? (ör. "Ayarlara nasıl girerim?")', '') : '');
    if (!q) return false;
    var stream = null;
    try {
      stream = await md.getDisplayMedia({ video: { frameRate: 1 }, audio: false });
      var v = d.createElement('video'); v.muted = true; v.srcObject = stream; v.playsInline = true; await v.play();
      await new Promise(function (ok) { if (v.videoWidth) ok(); else v.onloadedmetadata = ok; });
      var sc = Math.min(1, 1280 / (v.videoWidth || 1280)), cw = Math.max(1, Math.round(v.videoWidth * sc)), ch = Math.max(1, Math.round(v.videoHeight * sc));
      var cv = d.createElement('canvas'); cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(v, 0, 0, cw, ch);
      stream.getTracks().forEach(function (t) { t.stop(); }); stream = null;
      var url = cv.toDataURL('image/jpeg', 0.7), b64 = url.split(',')[1];
      var box = d.createElement('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'AETHRION gösterimi');
      box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(7,9,12,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;overflow:auto';
      box.innerHTML = '<div style="max-width:min(96vw,1100px);width:100%"><p style="color:#9fb3ad;margin:0 0 8px">AETHRION ekranına bakıyor…</p><img alt="Paylaşılan ekran" style="width:100%;border-radius:10px;background:#000"><button type="button" style="margin-top:12px;padding:10px 18px;border-radius:10px;border:0;background:#1fe0a1;color:#07090c;font-weight:800">Kapat</button></div>';
      d.body.appendChild(box); var img = box.querySelector('img'); img.src = url;
      box.querySelector('button').onclick = function () { box.remove(); try { w.speechSynthesis && w.speechSynthesis.cancel(); } catch (_) {} };
      try {
        var res = await ask(b64, cw, ch, q);
        box.querySelector('p').textContent = res && res.found ? 'Burası:' : 'Sonuç:';
        draw(img, res); speak(res && res.say);
      } catch (e) {
        box.querySelector('p').textContent = 'Gösterilemedi: ' + ((e && e.message) || 'bilinmeyen hata');
      }
      return true;
    } catch (e) {
      if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (_) {} });
      if (!(e && e.name === 'NotAllowedError')) alert('Ekran alınamadı: ' + ((e && e.message) || e));
      return false;
    }
  }
  w.AethrionPoint = { draw: draw, clear: clear, ask: ask, speak: speak, showOnScreen: showOnScreen };
  w.aethrionShowOnScreen = showOnScreen;
})(window, document);
