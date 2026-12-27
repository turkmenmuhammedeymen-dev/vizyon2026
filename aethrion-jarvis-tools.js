/* AETHRION JARVIS araçları: 📚 Kitaplık (kamera ile raf tarama) ve 🕵 İddia doğrulama (yalan haber dedektörü).
   Telefon Kumanda ve site JARVIS ortak kullanır. Fotoğraf yalnızca kullanıcı seçince alınır; raf kaydı yalnızca bu tarayıcıda tutulur. */
(function (w, d) {
  'use strict';
  if (w.AethrionTools) return;
  var SHELF_KEY = 'aethrion_books_v1';
  function el(tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function shelf() { try { var a = JSON.parse(w.localStorage.getItem(SHELF_KEY) || '[]'); return Array.isArray(a) ? a.slice(0, 200) : []; } catch (_) { return []; } }
  function saveShelf(a) { try { w.localStorage.setItem(SHELF_KEY, JSON.stringify(a.slice(0, 200))); } catch (_) {} }
  function downscale(file, maxW) {
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new w.Image();
      im.onload = function () {
        var sc = Math.min(1, maxW / (im.naturalWidth || maxW)), cv = d.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        ok({ b64: cv.toDataURL('image/jpeg', 0.7).split(',')[1], width: cv.width, height: cv.height });
      };
      im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('Fotoğraf okunamadı.')); };
      im.src = url;
    });
  }
  function fileBtn(label, capture, onFile) {
    var wrap = el('span'), inp = el('input'), b = el('button', 's', label); b.type = 'button';
    inp.type = 'file'; inp.accept = 'image/*'; if (capture) inp.setAttribute('capture', 'environment'); inp.style.display = 'none';
    b.onclick = function () { inp.click(); };
    inp.onchange = function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) onFile(f); };
    wrap.appendChild(inp); wrap.appendChild(b); return wrap;
  }
  /* ---------- İddia doğrulama ---------- */
  var COLORS = { 'DOĞRU': '#1fe0a1', 'YALAN': '#ff5d5d', 'KISMEN': '#f0b84a', 'DOĞRULANAMADI': '#9aa7a3' };
  function renderVerdict(box, r) {
    box.textContent = '';
    var v = String(r.verdict || 'DOĞRULANAMADI'), st = el('div', '', v === 'YALAN' ? '✗ YALAN' : v === 'DOĞRU' ? '✓ DOĞRU' : v === 'KISMEN' ? '◐ KISMEN DOĞRU' : '? DOĞRULANAMADI');
    st.style.cssText = 'display:inline-block;padding:6px 12px;border:3px solid ' + (COLORS[v] || COLORS['DOĞRULANAMADI']) + ';color:' + (COLORS[v] || COLORS['DOĞRULANAMADI']) + ';font-weight:900;letter-spacing:.06em;transform:rotate(-3deg);border-radius:6px;margin:6px 0';
    box.appendChild(st);
    box.appendChild(el('p', '', 'İddia: ' + (r.claim || '')));
    box.appendChild(el('p', '', r.reason || ''));
    (r.sources || []).forEach(function (u) {
      if (!/^https:\/\//.test(u)) return;
      var a = el('a', '', u.replace(/^https:\/\//, '').slice(0, 70)); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.display = 'block'; box.appendChild(a);
    });
    box.appendChild(el('small', '', 'Arama sonuçlarına dayanır; kaynak göstermeyen hüküm verilmez, emin olunamayan «doğrulanamadı» olarak kalır.'));
  }
  function mountFact(host, run) {
    host.textContent = '';
    var ta = el('textarea'); ta.rows = 3; ta.maxLength = 400; ta.placeholder = 'Doğrulanacak haberi/iddiayı yaz veya yapıştır'; ta.style.cssText = 'width:100%;box-sizing:border-box';
    ta.setAttribute('aria-label', 'Doğrulanacak iddia');
    var out = el('div'); out.setAttribute('role', 'status');
    function go(params) {
      out.textContent = 'Kaynaklar taranıyor…';
      return run('aethrionFactCheck', params).then(function (r) { renderVerdict(out, r); }).catch(function (e) { out.textContent = 'Doğrulanamadı: ' + ((e && e.message) || 'hata'); });
    }
    var row = el('div', 'row'), b = el('button', '', '🕵 Doğrula'); b.type = 'button';
    b.onclick = function () { var t = ta.value.trim(); if (t.length < 8) { out.textContent = 'İddia çok kısa.'; return; } go({ claim: t }); };
    row.appendChild(b);
    row.appendChild(fileBtn('📷 Ekran görüntüsünden', false, function (f) { out.textContent = 'Görüntü okunuyor…'; downscale(f, 1280).then(function (im) { return go({ imageBase64: im.b64 }); }).catch(function (e) { out.textContent = e.message; }); }));
    host.appendChild(ta); host.appendChild(row); host.appendChild(out);
  }
  /* ---------- Kitaplık ---------- */
  function mountBooks(host, run) {
    host.textContent = '';
    var found = [], idx = 0;
    var top = el('div', 'row'), out = el('div'), card = el('div'), mine = el('div');
    out.setAttribute('role', 'status');
    top.appendChild(fileBtn('📷 Rafı tara', true, function (f) {
      out.textContent = 'Raf taranıyor…'; card.textContent = '';
      downscale(f, 1280).then(function (im) { return run('aethrionBookScan', { imageBase64: im.b64, width: im.width, height: im.height }); }).then(function (r) {
        found = (r && r.books) || []; idx = 0;
        if (!found.length) { out.textContent = 'Okunabilir kitap bulunamadı. Kamerayı sabit tut, ışığı artır ve yeniden tara.'; return; }
        out.textContent = found.length + ' kitap okundu. Birini seç:'; list();
      }).catch(function (e) { out.textContent = 'Taranamadı: ' + ((e && e.message) || 'hata'); });
    }));
    function list() {
      card.textContent = '';
      found.forEach(function (b, i) { var x = el('button', 's', b.title + (b.author ? ' · ' + b.author : '')); x.type = 'button'; x.style.cssText = 'display:block;width:100%;text-align:left;margin:4px 0'; x.onclick = function () { idx = i; info(); }; card.appendChild(x); });
    }
    function info() {
      var b = found[idx]; card.textContent = ''; card.appendChild(el('p', '', 'Künye hazırlanıyor…'));
      run('aethrionBookInfo', { title: b.title, author: b.author }).then(function (r) {
        card.textContent = '';
        card.appendChild(el('h3', '', r.title || b.title));
        card.appendChild(el('p', '', [r.author, r.kind, r.year].filter(Boolean).join(' · ')));
        card.appendChild(el('p', '', r.known ? r.summary : 'Bu kitap hakkında güvenilir bilgim yok; uydurmuyorum.'));
        card.appendChild(el('small', '', 'Yapay zekâ özetidir, hatalı olabilir.'));
        var sel = el('select'); ['okunacak', 'okunuyor', 'okundu'].forEach(function (s) { var o = el('option', '', s); o.value = s; sel.appendChild(o); }); sel.setAttribute('aria-label', 'Okuma durumu');
        var row = el('div', 'row'), next = el('button', 's', 'Sonraki ›'), put = el('button', 's', '📚 Rafa koy'); next.type = put.type = 'button';
        next.onclick = function () { idx = (idx + 1) % found.length; info(); };
        put.onclick = function () { var a = shelf().filter(function (x) { return x.title !== (r.title || b.title); }); a.unshift({ title: r.title || b.title, author: r.author || b.author || '', status: sel.value, at: new Date().toISOString() }); saveShelf(a); renderMine(); out.textContent = '«' + (r.title || b.title) + '» rafına eklendi.'; };
        row.appendChild(sel); row.appendChild(next); row.appendChild(put); card.appendChild(row);
      }).catch(function (e) { card.textContent = 'Künye alınamadı: ' + ((e && e.message) || 'hata'); });
    }
    function renderMine() {
      mine.textContent = ''; var a = shelf(); if (!a.length) return;
      mine.appendChild(el('h4', '', 'Rafım (' + a.length + ')'));
      a.slice(0, 30).forEach(function (x) { mine.appendChild(el('div', '', '• ' + x.title + (x.author ? ' — ' + x.author : '') + ' [' + x.status + ']')); });
    }
    host.appendChild(top); host.appendChild(out); host.appendChild(card); host.appendChild(mine); renderMine();
  }
  /* Site JARVIS için modal */
  function openModal(kind) {
    var cur = w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current(), tok = cur && cur.getSessionToken && cur.getSessionToken();
    var box = el('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', kind === 'books' ? 'Kitaplık' : 'İddia doğrulama');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(7,9,12,.94);color:#e6fff6;overflow:auto;padding:16px';
    var inner = el('div'); inner.style.cssText = 'max-width:560px;margin:0 auto'; var x = el('button', '', 'Kapat'); x.type = 'button'; x.onclick = function () { box.remove(); };
    var host = el('div'); inner.appendChild(el('h2', '', kind === 'books' ? '📚 Kitaplık' : '🕵 İddia doğrulama')); inner.appendChild(host); inner.appendChild(x); box.appendChild(inner); d.body.appendChild(box);
    if (!tok) { host.textContent = 'Önce AETHRION hesabına giriş yap.'; return; }
    var run = function (fn, p) { return w.Parse.Cloud.run(fn, p, { sessionToken: tok }); };
    (kind === 'books' ? mountBooks : mountFact)(host, run);
  }
  w.AethrionTools = { mountFact: mountFact, mountBooks: mountBooks, openModal: openModal, shelf: shelf };
})(window, document);
