/* AETHRION Extras panelleri — Bilgi Bankası ve Belge Sohbeti, Paylaşımlarım, Ortak Çalışma Alanı, Sesli Not ve Planlar, Dil Koçu,
   Takip Kuralları, E-posta Asistanı, Sunum Üretici, Hızlı Sor (+tarayıcı eklentisi), Davet ve Bonus; yönetici: Yönetici Özeti,
   Destek Gelen Kutusu, Kötüye Kullanım Tarayıcısı, Sürüm Notu Yazıcısı. Sunucu: back4app/aethrion-extras.js. Suite yardımcılarını kullanır. */
(function (w, d) {
  'use strict';
  var H = null;
  function esc(s) { return H.esc(s); }
  function run(fn, p) { return H.run(fn, p); }
  function wrap(h) { return H.wrap(h); }
  function on(r, s, e, f) { H.on(r, s, e, f); }
  function busy(b, f) { return H.busy(b, f); }
  function toast(t, k) { H.toast(t, k); }
  function all(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function val(root, sel) { var e = root.querySelector(sel); return e ? e.value : ''; }
  function today() { return new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10); }
  function alive(b) { return d.body.contains(b); }
  function css() {
    if (d.getElementById('aexCss')) return; var s = d.createElement('style'); s.id = 'aexCss';
    s.textContent = [
      '.aex-bars{display:flex;align-items:flex-end;gap:4px;height:70px}.aex-bars i{flex:1;min-width:6px;border-radius:5px 5px 0 0;background:linear-gradient(180deg,#008673,#006c5c);min-height:2px}',
      '.aex-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.aex-kpi>div{background:#f1fdfa;border:1px solid #d5e7e3;border-radius:12px;padding:10px 12px}.aex-kpi b{display:block;font:700 24px Sora,"DM Sans",Inter,system-ui,sans-serif;color:#0d2c26}.aex-kpi span{font-size:12px;color:#498174}',
      '.aex-up{color:#1e9871!important}.aex-down{color:#be4146!important}',
      '.aex-chip{display:inline-block;padding:2px 9px;border-radius:99px;font:700 11px Inter,system-ui,sans-serif;background:#def3ed;color:#006c5c}.aex-chip.hi{background:#fde6e5;color:#be4146}.aex-chip.lo{background:#eaf6f3;color:#498174}.aex-chip.ok{background:#e0f5ee;color:#1e9871}',
      '.aex-drop{border:2px dashed #bfdad4;border-radius:14px;padding:18px;text-align:center;color:#498174;cursor:pointer}.aex-drop:hover,.aex-drop.on{border-color:#006c5c;background:#eaf6f3}',
      '.aex-q{display:grid;gap:8px}.aex-opt{text-align:left;border:1px solid #bfdad4;background:#fff;border-radius:11px;padding:10px 12px;cursor:pointer;font:600 14px Inter,system-ui,sans-serif;color:#06221d}.aex-opt:hover{border-color:#006c5c}.aex-opt.ok{background:#e0f5ee;border-color:#1e9871}.aex-opt.bad{background:#fde6e5;border-color:#be4146}',
      '.aex-mic{width:56px;height:56px;border-radius:50%;border:0;background:linear-gradient(180deg,#008673,#006c5c);color:#fff;font-size:22px;cursor:pointer;box-shadow:0 10px 22px -10px rgba(0,108,92,.8)}.aex-mic.rec{background:#be4146;animation:aexPulse 1s infinite}@keyframes aexPulse{50%{transform:scale(1.08)}}',
      '.aex-link{word-break:break-all;font:600 13px ui-monospace,Menlo,monospace;background:#f1fdfa;border:1px solid #d5e7e3;border-radius:10px;padding:8px 10px}',
      '.aex-slide{border:1px solid #d5e7e3;border-radius:12px;padding:12px;background:#fff;display:grid;gap:6px}.aex-slide textarea{min-height:70px}',
      '.aex-todo{display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #e1f0ec}.aex-todo.done span{text-decoration:line-through;opacity:.55}'
    ].join('\n'); d.head.appendChild(s);
  }
  function guard(label, sub, fn) { css(); H.guard(null, label, sub, fn); }
  function copy(text, ok) { try { w.navigator.clipboard.writeText(text).then(function () { toast(ok || 'Kopyalandı', 'success'); }, function () { toast('Kopyalanamadı', 'error'); }); } catch (e) { toast('Kopyalanamadı', 'error'); } }
  function download(name, mime, text) { var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.download = name; d.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function ics(events) {
    function z(n) { return (n < 10 ? '0' : '') + n; }
    function stamp(dt) { return dt.getUTCFullYear() + z(dt.getUTCMonth() + 1) + z(dt.getUTCDate()) + 'T' + z(dt.getUTCHours()) + z(dt.getUTCMinutes()) + '00Z'; }
    function t(s) { return String(s || '').replace(/[\\;,]/g, function (c) { return '\\' + c; }).replace(/\r?\n/g, '\\n'); }
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AETHRION//TR', 'CALSCALE:GREGORIAN'];
    events.forEach(function (e, i) {
      L.push('BEGIN:VEVENT', 'UID:aethrion-' + Date.now() + '-' + i + '@aethrion.dev', 'DTSTAMP:' + stamp(new Date()));
      if (e.allDay) { L.push('DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + e.date.replace(/-/g, '')); }
      else { L.push('DTSTART:' + stamp(e.start), 'DTEND:' + stamp(new Date(e.start.getTime() + (e.min || 30) * 60000))); }
      L.push('SUMMARY:' + t(e.title), 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.join('\r\n');
  }
  function linkFor(token) { return w.location.origin + '/paylasim.html?t=' + token; }
  function shareNow(payload, btn) {
    return busy(btn, function () { return run('aethrionShareCreate', payload).then(function (r) { var u = linkFor(r.token); copy(u, 'Paylaşım bağlantısı kopyalandı'); w.prompt('Paylaşım bağlantın (30 gün geçerli):', u); }); });
  }
  function loadScript(url, ready) {
    if (ready()) return Promise.resolve();
    return new Promise(function (res, rej) { var s = d.createElement('script'); s.src = url; s.async = true; s.onload = function () { ready() ? res() : rej(new Error('Kütüphane yüklenemedi.')); }; s.onerror = function () { rej(new Error('Kütüphane yüklenemedi; internet bağlantını kontrol et.')); }; d.head.appendChild(s); });
  }
  function readFile(file) {
    var name = String(file.name || ''), ext = (name.toLowerCase().match(/\.([a-z0-9]{1,8})$/) || [])[1] || '';
    if (file.size > 12 * 1024 * 1024) return Promise.reject(new Error(name + ': en fazla 12 MB olabilir.'));
    if (ext === 'docx') return loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js', function () { return !!w.mammoth; }).then(function () { return file.arrayBuffer(); }).then(function (b) { return w.mammoth.extractRawText({ arrayBuffer: b }); }).then(function (r) { return String(r.value || ''); });
    if (ext === 'xlsx' || ext === 'xls') return loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', function () { return !!w.XLSX; }).then(function () { return file.arrayBuffer(); }).then(function (b) { var wb = w.XLSX.read(b, { type: 'array' }); return wb.SheetNames.map(function (n) { return 'Sayfa: ' + n + '\n' + w.XLSX.utils.sheet_to_csv(wb.Sheets[n]); }).join('\n\n'); });
    if (ext === 'pdf') {
      return loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', function () { return !!w.pdfjsLib; }).then(function () {
        return w.fetch('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js').then(function (r) { return r.text(); });
      }).then(function (src) {
        w.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        return file.arrayBuffer();
      }).then(function (buf) { return w.pdfjsLib.getDocument({ data: buf }).promise; }).then(function (pdf) {
        var out = [], chain = Promise.resolve(); var n = Math.min(pdf.numPages, 120);
        for (var i = 1; i <= n; i++) (function (i) { chain = chain.then(function () { return pdf.getPage(i); }).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { out.push(tc.items.map(function (x) { return x.str; }).join(' ')); }); })(i);
        return chain.then(function () { return out.join('\n\n'); });
      });
    }
    if (/^(txt|md|csv|json|html?|xml|ya?ml|log|sql|js|ts|py|css|java|c|cpp|go|rs|php|rb|sh|tsv|rtf)$/i.test(ext) || /^text\//.test(file.type)) return file.text();
    return Promise.reject(new Error(name + ': bu dosya türü okunamıyor (PDF, DOCX, XLSX, TXT, MD, CSV, JSON, HTML ve kod dosyaları desteklenir).'));
  }

  /* ---------------- Bilgi Bankası ve Belge Sohbeti ---------------- */
  function kbPanel(label) {
    guard(label, 'Belgelerini yükle, sorular sor; cevaplar kaynak parçalarıyla gelir', function (b) {
      function paint() {
        return run('aethrionKbList').then(function (r) {
          b.innerHTML = wrap(
            '<div class="aes-card"><h3>Belge ekle <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' +
            '<label class="aex-drop" id="kbDrop">PDF, DOCX, XLSX, TXT, MD, CSV, JSON… dosyalarını seç veya buraya bırak<input type="file" id="kbFile" multiple style="display:none" accept=".pdf,.docx,.xlsx,.xls,.txt,.md,.csv,.json,.html,.htm,.xml,.yml,.yaml,.log,.sql,.js,.ts,.py,.css,.java,.go,.php,.rb,.sh"></label>' +
            '<details><summary class="aes-note" style="cursor:pointer">veya metni yapıştır</summary><div class="aes-card" style="margin-top:8px"><input id="kbTitle" maxlength="90" placeholder="Başlık" aria-label="Başlık"><textarea id="kbText" placeholder="Belge metni" aria-label="Belge metni"></textarea><button class="aes-btn pri" id="kbSavePaste">Kaydet</button></div></details>' +
            '<p class="aes-note" id="kbStatus">Dosyalar tarayıcında okunur; yalnızca çıkarılan metin hesabına kaydedilir. Parola/anahtar içeren metin reddedilir.</p></div>' +
            '<div class="aes-card"><h3>Belgelerim</h3>' + (r.items.length ? '<div class="aes-grid">' + r.items.map(function (x) { return '<div class="aes-item"><label class="aes-row"><input type="checkbox" data-sel="' + x.id + '" checked style="width:auto"><b>' + esc(x.title) + '</b></label><div class="aes-note">' + x.chars.toLocaleString('tr-TR') + ' karakter · ' + H.ago(x.createdAt) + '</div><div class="aes-note">' + esc(x.preview) + '…</div><div class="aes-row"><button class="aes-btn" data-share="' + x.id + '">Paylaş</button><button class="aes-btn bad" data-del="' + x.id + '">Sil</button></div></div>'; }).join('') + '</div>' : '<p class="aes-note">Henüz belge yok. Yukarıdan ekle.</p>') + '</div>' +
            '<div class="aes-card"><h3>Belgelerine sor</h3><div class="aes-row"><input class="grow" id="kbQ" maxlength="800" placeholder="Örn: İzin politikası nedir? Sözleşmedeki fesih şartlarını özetle" aria-label="Soru"><button class="aes-btn pri" id="kbAsk">Sor</button></div><div id="kbOut"></div></div>');
          var drop = b.querySelector('#kbDrop'), fi = b.querySelector('#kbFile'), st = b.querySelector('#kbStatus');
          function handle(files) {
            var list = Array.prototype.slice.call(files || []); if (!list.length) return;
            var chain = Promise.resolve(), okN = 0;
            list.forEach(function (f) { chain = chain.then(function () { st.textContent = 'Okunuyor: ' + f.name + '…'; return readFile(f); }).then(function (t) { t = String(t || '').replace(/\u0000/g, '').trim(); if (t.length < 20) throw new Error(f.name + ': okunabilir metin bulunamadı (taranmış görsel PDF olabilir).'); return run('aethrionKbSave', { title: f.name.replace(/\.[^.]+$/, ''), text: t.slice(0, 120000) }); }).then(function () { okN++; }).catch(function (e) { toast(H.msg(e), 'error'); }); });
            chain.then(function () { if (okN) toast(okN + ' belge eklendi', 'success'); paint(); });
          }
          fi.onchange = function () { handle(fi.files); };
          ['dragover', 'dragenter'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('on'); }); });
          ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('on'); if (ev === 'drop') handle(e.dataTransfer.files); }); });
          on(b, '#kbSavePaste', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionKbSave', { title: val(b, '#kbTitle'), text: val(b, '#kbText') }).then(function () { toast('Kaydedildi', 'success'); return paint(); }); }); });
          all(b, '[data-del]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Belge silinsin mi?')) return; busy(x, function () { return run('aethrionKbDelete', { id: x.getAttribute('data-del') }).then(paint); }); }; });
          all(b, '[data-share]').forEach(function (x) { x.onclick = function () { shareNow({ kind: 'kbdoc', refId: x.getAttribute('data-share') }, x); }; });
          function ask() {
            var ids = all(b, '[data-sel]').filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-sel'); }), out = b.querySelector('#kbOut');
            out.innerHTML = '<p class="aes-note">Cevaplanıyor…</p>';
            return run('aethrionKbAsk', { question: val(b, '#kbQ'), ids: ids }).then(function (a) {
              out.innerHTML = '<div class="aes-out">' + esc(a.answer) + '</div><div class="aes-row"><button class="aes-btn" id="kbCopy">Cevabı kopyala</button><button class="aes-btn" id="kbShareA">Paylaş</button></div><h3 style="margin-top:10px">Kaynaklar</h3>' + a.sources.map(function (s) { return '<div class="aes-item"><b>[' + s.ref + '] ' + esc(s.title) + '</b><div class="aes-note">' + esc(s.excerpt) + '…</div></div>'; }).join('');
              on(out, '#kbCopy', 'click', function () { copy(a.answer); });
              on(out, '#kbShareA', 'click', function (e) { shareNow({ kind: 'text', title: val(b, '#kbQ').slice(0, 80), content: 'Soru: ' + val(b, '#kbQ') + '\n\n' + a.answer }, e.currentTarget); });
            }).catch(function (e) { out.innerHTML = '<p class="aes-bad">' + esc(H.msg(e)) + '</p>'; });
          }
          on(b, '#kbAsk', 'click', function (e) { busy(e.currentTarget, ask); });
          on(b, '#kbQ', 'keydown', function (e) { if (e.key === 'Enter') ask(); });
        });
      }
      return paint();
    });
  }

  /* ---------------- Paylaşımlarım ---------------- */
  function sharesPanel(label) {
    guard(label, 'Sohbet, not, mini uygulama ve sunumlarını bağlantıyla paylaş; istediğin an kapat', function (b) {
      function paint() {
        return Promise.all([run('aethrionShareList'), run('aethrionMeetingList').catch(function () { return { items: [] }; }), run('aethrionMiniAppList').catch(function () { return { items: [] }; }), run('aethrionKbList').catch(function () { return { items: [] }; }), run('aethrionPlanList').catch(function () { return { items: [] }; })]).then(function (res) {
          var r = res[0], src = { meeting: res[1].items, miniapp: res[2].items, kbdoc: res[3].items, plan: res[4].items }, names = { meeting: 'Toplantı notu', miniapp: 'Mini uygulama', kbdoc: 'Bilgi bankası belgesi', plan: 'Plan', text: 'Metin', deck: 'Sunum' };
          b.innerHTML = wrap('<div class="aes-card"><h3>Yeni paylaşım <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' +
            '<div class="aes-row"><select id="shKind" style="max-width:220px"><option value="meeting">Toplantı notu</option><option value="miniapp">Mini uygulama</option><option value="kbdoc">Bilgi bankası belgesi</option><option value="plan">Plan</option><option value="text">Serbest metin</option></select><select id="shItem" class="grow"></select><select id="shDays" style="max-width:140px"><option value="7">7 gün</option><option value="30" selected>30 gün</option><option value="90">90 gün</option><option value="365">1 yıl</option></select></div>' +
            '<textarea id="shText" placeholder="Paylaşılacak metin" style="display:none"></textarea><button class="aes-btn pri" id="shGo">Bağlantı oluştur</button><p class="aes-note">Bağlantıya sahip herkes salt okunur görür; e-postan görünmez. Sunumları “Sunum Üretici”den paylaşabilirsin.</p></div>' +
            '<div class="aes-card"><h3>Açık bağlantılarım</h3>' + (r.items.length ? r.items.map(function (x) { return '<div class="aes-item"><div class="aes-row"><b class="grow">' + esc(x.title) + '</b><span class="aex-chip">' + esc(names[x.kind] || x.kind) + '</span></div><div class="aex-link">' + esc(linkFor(x.token)) + '</div><div class="aes-note">' + x.views + ' görüntülenme · bitiş ' + H.ago(x.expiresAt) + '</div><div class="aes-row"><button class="aes-btn" data-cp="' + x.token + '">Kopyala</button><a class="aes-btn" target="_blank" rel="noopener" href="' + esc(linkFor(x.token)) + '">Aç</a><button class="aes-btn bad" data-rv="' + x.id + '">Kapat</button></div></div>'; }).join('') : '<p class="aes-note">Henüz paylaşım yok.</p>') + '</div>');
          function fill() { var k = val(b, '#shKind'), sel = b.querySelector('#shItem'), ta = b.querySelector('#shText'); ta.style.display = k === 'text' ? '' : 'none'; sel.style.display = k === 'text' ? 'none' : ''; sel.innerHTML = (src[k] || []).map(function (x) { return '<option value="' + x.id + '">' + esc(x.title) + '</option>'; }).join('') || '<option value="">(kayıt yok)</option>'; }
          on(b, '#shKind', 'change', fill); fill();
          on(b, '#shGo', 'click', function (e) { var k = val(b, '#shKind'); busy(e.currentTarget, function () { var p = { kind: k, days: Number(val(b, '#shDays')) }; if (k === 'text') p.content = val(b, '#shText'); else p.refId = val(b, '#shItem'); return run('aethrionShareCreate', p).then(function (x) { copy(linkFor(x.token), 'Bağlantı kopyalandı'); return paint(); }); }); });
          all(b, '[data-cp]').forEach(function (x) { x.onclick = function () { copy(linkFor(x.getAttribute('data-cp'))); }; });
          all(b, '[data-rv]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Bağlantı kapatılsın mı? Link artık çalışmaz.')) return; busy(x, function () { return run('aethrionShareRevoke', { id: x.getAttribute('data-rv') }).then(paint); }); }; });
        });
      }
      return paint();
    });
  }

  /* ---------------- Ortak Çalışma Alanı ---------------- */
  function wsPanel(label) {
    guard(label, 'Takım arkadaşlarınla ortak not defteri', function (b) {
      var timer = null, curId = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function list() {
        stop();
        return run('aethrionWsList').then(function (r) {
          b.innerHTML = wrap('<div class="aes-card"><h3>Çalışma alanların</h3>' + (r.items.length ? '<div class="aes-grid">' + r.items.map(function (x) { return '<div class="aes-item"><b>' + esc(x.name) + '</b><div class="aes-note">' + (x.owner ? 'Sahibi sensin' : 'Üyesin') + ' · ' + (Object.keys(x.members).length + 1) + ' kişi</div><button class="aes-btn pri" data-open="' + x.id + '">Aç</button></div>'; }).join('') + '</div>' : '<p class="aes-note">Henüz çalışma alanın yok.</p>') +
            '<div class="aes-row"><input class="grow" id="wsName" maxlength="60" placeholder="Yeni çalışma alanı adı" aria-label="Ad"><button class="aes-btn pri" id="wsNew">Oluştur</button></div><p class="aes-note">Paketinde en fazla ' + r.cap + ' alan sahibi olabilirsin; üye olduğun alanların sınırı yok.</p></div>');
          on(b, '#wsNew', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionWsCreate', { name: val(b, '#wsName') }).then(function (x) { return open(x.item.id); }); }); });
          all(b, '[data-open]').forEach(function (x) { x.onclick = function () { open(x.getAttribute('data-open')); }; });
        });
      }
      function open(id) {
        curId = id; stop();
        return run('aethrionWsNoteList', { id: id }).then(function (r) {
          var me = H.user() && H.user().id, ws = r.ws, mem = Object.keys(ws.members).map(function (k) { return '<span class="aex-chip">' + esc(ws.members[k]) + (ws.owner ? ' <a href="#" data-rm="' + k + '" aria-label="Çıkar" style="color:inherit">✕</a>' : '') + '</span>'; }).join(' ');
          b.innerHTML = wrap('<div class="aes-card"><div class="aes-row"><button class="aes-btn" id="wsBack">← Alanlar</button><h3 class="grow" style="margin:0">' + esc(ws.name) + '</h3>' + (ws.owner ? '<button class="aes-btn bad" id="wsDel">Alanı sil</button>' : '<button class="aes-btn bad" id="wsLeave">Ayrıl</button>') + '</div><div class="aes-row"><span class="aes-note">Üyeler:</span> ' + (mem || '<span class="aes-note">yalnızca sen</span>') + '</div>' +
            (ws.owner ? '<div class="aes-row"><input class="grow" id="wsMail" type="email" placeholder="Üyenin AETHRION e-postası" aria-label="E-posta"><button class="aes-btn" id="wsInv">Ekle</button></div>' : '') + '</div>' +
            '<div class="aes-card"><h3>Yeni not</h3><input id="wnTitle" maxlength="90" placeholder="Başlık" aria-label="Başlık"><textarea id="wnText" placeholder="Not metni" aria-label="Not"></textarea><button class="aes-btn pri" id="wnAdd">Ekle</button></div>' +
            '<div class="aes-card"><h3>Notlar <small class="aes-note">(20 sn’de bir yenilenir)</small></h3>' + (r.items.length ? r.items.map(function (n) { return '<div class="aes-item" data-n="' + n.id + '"><div class="aes-row"><b class="grow">' + esc(n.title) + '</b><span class="aes-note">' + esc(n.author) + ' · ' + H.ago(n.updatedAt) + '</span></div><div style="white-space:pre-wrap">' + esc(n.text) + '</div><div class="aes-row"><button class="aes-btn" data-ed="' + n.id + '">Düzenle</button>' + (n.authorId === me || ws.owner ? '<button class="aes-btn bad" data-nd="' + n.id + '">Sil</button>' : '') + '</div></div>'; }).join('') : '<p class="aes-note">Henüz not yok.</p>') + '</div>');
          on(b, '#wsBack', 'click', list);
          on(b, '#wsDel', 'click', function (e) { if (!w.confirm('Çalışma alanı ve tüm notlar silinsin mi?')) return; busy(e.currentTarget, function () { return run('aethrionWsDelete', { id: id }).then(list); }); });
          on(b, '#wsLeave', 'click', function (e) { if (!w.confirm('Alandan ayrılmak istiyor musun?')) return; busy(e.currentTarget, function () { return run('aethrionWsRemove', { id: id }).then(list); }); });
          on(b, '#wsInv', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionWsInvite', { id: id, email: val(b, '#wsMail') }).then(function () { toast('Üye eklendi', 'success'); return open(id); }); }); });
          all(b, '[data-rm]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); if (!w.confirm('Üye çıkarılsın mı?')) return; run('aethrionWsRemove', { id: id, userId: x.getAttribute('data-rm') }).then(function () { return open(id); }).catch(function (e) { toast(H.msg(e), 'error'); }); }; });
          on(b, '#wnAdd', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionWsNoteSave', { id: id, title: val(b, '#wnTitle'), text: val(b, '#wnText') }).then(function () { return open(id); }); }); });
          all(b, '[data-nd]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Not silinsin mi?')) return; busy(x, function () { return run('aethrionWsNoteDelete', { id: id, noteId: x.getAttribute('data-nd') }).then(function () { return open(id); }); }); }; });
          all(b, '[data-ed]').forEach(function (x) {
            x.onclick = function () { var n = r.items.filter(function (i) { return i.id === x.getAttribute('data-ed'); })[0], box = b.querySelector('[data-n="' + n.id + '"]'); stop();
              box.innerHTML = '<input id="eT" maxlength="90" value="' + esc(n.title) + '" aria-label="Başlık"><textarea id="eX" aria-label="Not">' + esc(n.text) + '</textarea><div class="aes-row"><button class="aes-btn pri" id="eS">Kaydet</button><button class="aes-btn" id="eC">Vazgeç</button></div>';
              on(box, '#eC', 'click', function () { open(id); }); on(box, '#eS', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionWsNoteSave', { id: id, noteId: n.id, title: val(box, '#eT'), text: val(box, '#eX') }).then(function () { return open(id); }); }); }); };
          });
          timer = setInterval(function () { if (!alive(b) || !curId) { stop(); return; } if (b.querySelector('#eS') || b.querySelector('#wnText') && b.querySelector('#wnText').value) return; open(curId); }, 20000);
        }).catch(function (e) { toast(H.msg(e), 'error'); return list(); });
      }
      return list();
    });
  }

  /* ---------------- Sesli Not ve Planlar ---------------- */
  function planPanel(label) {
    guard(label, 'Konuşarak not al; yapılacaklar listesi ve takvim dosyası otomatik çıksın', function (b) {
      var SR = w.SpeechRecognition || w.webkitSpeechRecognition, rec = null, draft = null;
      function paint() {
        return run('aethrionPlanList').then(function (r) {
          b.innerHTML = wrap('<div class="aes-card"><h3>Notunu söyle veya yaz</h3><div class="aes-row">' + (SR ? '<button class="aex-mic" id="plMic" aria-label="Konuşmaya başla/durdur">🎙</button>' : '') + '<span class="aes-note grow" id="plSt">' + (SR ? 'Mikrofona dokun, konuş; tekrar dokununca durur.' : 'Bu tarayıcıda sesli giriş yok; metni yaz (Chrome/Edge/Safari’de sesli giriş çalışır).') + '</span></div>' +
            '<textarea id="plText" placeholder="Örn: Cuma günü sunumu bitirmem lazım, yarın Ali’yi arayıp toplantı ayarlamalıyım, pazartesi faturaları göndereceğim"></textarea><button class="aes-btn pri" id="plGo">Plana çevir</button><div id="plDraft"></div></div>' +
            '<div class="aes-card"><h3>Planlarım <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' + (r.items.length ? r.items.map(function (p) { var done = p.items.filter(function (x) { return x.done; }).length; return '<div class="aes-item" data-p="' + p.id + '"><div class="aes-row"><b class="grow">' + esc(p.title) + '</b><span class="aex-chip ' + (done === p.items.length ? 'ok' : '') + '">' + done + '/' + p.items.length + '</span></div>' + p.items.map(function (x, i) { return '<label class="aex-todo' + (x.done ? ' done' : '') + '"><input type="checkbox" style="width:auto" data-t="' + p.id + ':' + i + '"' + (x.done ? ' checked' : '') + '><span>' + esc(x.task) + (x.due ? ' <small class="aes-note">· ' + esc(x.due) + '</small>' : '') + (x.priority === 'high' ? ' <span class="aex-chip hi">öncelikli</span>' : '') + '</span></label>'; }).join('') + '<div class="aes-row"><button class="aes-btn" data-ics="' + p.id + '">Takvime ekle (.ics)</button><button class="aes-btn" data-pshare="' + p.id + '">Paylaş</button><button class="aes-btn bad" data-pdel="' + p.id + '">Sil</button></div></div>'; }).join('') : '<p class="aes-note">Henüz plan yok.</p>') + '</div>');
          var mic = b.querySelector('#plMic'), ta = b.querySelector('#plText'), st = b.querySelector('#plSt');
          if (mic) mic.onclick = function () {
            if (rec) { rec.stop(); return; }
            rec = new SR(); rec.lang = 'tr-TR'; rec.continuous = true; rec.interimResults = true; var base = ta.value ? ta.value + ' ' : '';
            rec.onresult = function (ev) { var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; ta.value = base + t; };
            rec.onerror = function (ev) { st.textContent = ev.error === 'not-allowed' ? 'Mikrofon izni verilmedi.' : 'Ses hatası: ' + ev.error; };
            rec.onend = function () { rec = null; if (mic) mic.classList.remove('rec'); if (st.textContent.indexOf('Dinleniyor') === 0) st.textContent = 'Durdu. Metni düzenleyip “Plana çevir”e bas.'; };
            try { rec.start(); mic.classList.add('rec'); st.textContent = 'Dinleniyor… konuş.'; } catch (e) { rec = null; }
          };
          on(b, '#plGo', 'click', function (e) {
            if (rec) rec.stop();
            busy(e.currentTarget, function () { return run('aethrionVoicePlan', { text: ta.value }).then(function (x) {
              draft = x; var box = b.querySelector('#plDraft');
              box.innerHTML = '<h3 style="margin-top:12px">' + esc(x.title) + '</h3><p class="aes-note">' + esc(x.summary) + '</p>' + x.items.map(function (it, i) { return '<div class="aes-row" data-i="' + i + '"><input type="checkbox" checked style="width:auto" aria-label="Dahil"><input class="grow" value="' + esc(it.task) + '" aria-label="İş"><input type="date" value="' + esc(it.due) + '" style="max-width:160px" aria-label="Tarih"><select style="max-width:110px" aria-label="Öncelik"><option value="high"' + (it.priority === 'high' ? ' selected' : '') + '>Yüksek</option><option value="normal"' + (it.priority === 'normal' ? ' selected' : '') + '>Normal</option><option value="low"' + (it.priority === 'low' ? ' selected' : '') + '>Düşük</option></select></div>'; }).join('') + '<button class="aes-btn pri" id="plSave">Planı kaydet</button>';
              on(box, '#plSave', 'click', function (ev) { busy(ev.currentTarget, function () { var items = all(box, '[data-i]').filter(function (r) { return r.querySelector('input[type=checkbox]').checked; }).map(function (r) { var f = r.querySelectorAll('input'); return { task: f[1].value, due: f[2].value, priority: r.querySelector('select').value, done: false }; }); return run('aethrionPlanSave', { title: draft.title, summary: draft.summary, items: items }).then(function () { toast('Plan kaydedildi', 'success'); return paint(); }); }); });
            }); });
          });
          all(b, '[data-t]').forEach(function (x) { x.onchange = function () { var a = x.getAttribute('data-t').split(':'); run('aethrionPlanToggle', { id: a[0], index: Number(a[1]), done: x.checked }).then(function () { x.closest('.aex-todo').classList.toggle('done', x.checked); }).catch(function (e) { x.checked = !x.checked; toast(H.msg(e), 'error'); }); }; });
          all(b, '[data-pdel]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Plan silinsin mi?')) return; busy(x, function () { return run('aethrionPlanDelete', { id: x.getAttribute('data-pdel') }).then(paint); }); }; });
          all(b, '[data-pshare]').forEach(function (x) { x.onclick = function () { shareNow({ kind: 'plan', refId: x.getAttribute('data-pshare') }, x); }; });
          all(b, '[data-ics]').forEach(function (x) { x.onclick = function () { var p = r.items.filter(function (i) { return i.id === x.getAttribute('data-ics'); })[0], ev = p.items.filter(function (i) { return /^\d{4}-\d\d-\d\d$/.test(i.due); }).map(function (i) { return { allDay: true, date: i.due, title: i.task }; }); if (!ev.length) { toast('Tarihli iş yok; önce tarih ekle.', 'error'); return; } download('aethrion-plan.ics', 'text/calendar', ics(ev)); }; });
        });
      }
      return paint();
    });
  }

  /* ---------------- Dil Koçu ve Çalışma Takibi ---------------- */
  function studyPanel(label) {
    guard(label, 'Günlük hedef, seri ve yapay zekâ destekli mini sınavlar', function (b) {
      var tm = null, t0 = 0;
      function paint() {
        return run('aethrionStudyGet').then(function (r) {
          var s = r.study, max = Math.max.apply(null, s.days.map(function (x) { return x.min; }).concat([s.goal, 1]));
          b.innerHTML = wrap('<div class="aes-card"><h3>Bugün</h3><div class="aex-kpi"><div><b>' + s.streak + ' 🔥</b><span>günlük seri (en iyi ' + s.best + ')</span></div><div><b>' + s.today + ' / ' + s.goal + '</b><span>dakika (günlük hedef)</span></div><div><b>' + s.xp + '</b><span>toplam puan</span></div><div><b>' + s.quizzes + '</b><span>çözülen sınav</span></div></div>' + H.bar(s.today, s.goal) +
            '<div class="aex-bars" aria-label="Son 14 gün">' + s.days.map(function (x) { return '<i title="' + x.day + ': ' + x.min + ' dk" style="height:' + Math.max(3, Math.round(x.min / max * 70)) + 'px;opacity:' + (x.min >= s.goal ? 1 : .45) + '"></i>'; }).join('') + '</div><p class="aes-note">Son 14 gün · koyu çubuk = hedef tamam. Toplam ' + s.totalMin + ' dk.</p></div>' +
            '<div class="aes-card"><h3>Çalışma ekle</h3><div class="aes-row"><input type="number" id="stMin" min="1" max="600" placeholder="Dakika" style="max-width:120px" aria-label="Dakika"><button class="aes-btn pri" id="stAdd">Kaydet</button><span class="aes-note">veya</span><button class="aes-btn" id="stTimer">▶ Zamanlayıcı başlat</button><span id="stClock" class="aes-note"></span></div><div class="aes-row"><label class="aes-note">Günlük hedef (dk)</label><input type="number" id="stGoal" min="5" max="240" value="' + s.goal + '" style="max-width:100px" aria-label="Hedef"><button class="aes-btn" id="stGoalSave">Güncelle</button></div></div>' +
            '<div class="aes-card"><h3>Mini sınav</h3><div class="aes-row"><input class="grow" id="qzTopic" maxlength="120" placeholder="Konu: örn. İngilizce geçmiş zaman, Osmanlı tarihi, SQL join" aria-label="Konu"><select id="qzLevel" style="max-width:130px"><option>başlangıç</option><option selected>orta</option><option>ileri</option></select><select id="qzN" style="max-width:90px"><option>3</option><option selected>5</option><option>8</option></select><button class="aes-btn pri" id="qzGo">Sınav oluştur</button></div><div id="qzBox"></div></div>');
          on(b, '#stAdd', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionStudyLog', { minutes: Number(val(b, '#stMin')) }).then(function () { toast('Kaydedildi', 'success'); return paint(); }); }); });
          on(b, '#stGoalSave', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionStudySetGoal', { minutes: Number(val(b, '#stGoal')) }).then(paint); }); });
          on(b, '#stTimer', 'click', function (e) { var btn = e.currentTarget, clock = b.querySelector('#stClock');
            if (tm) { clearInterval(tm); tm = null; var min = Math.max(1, Math.round((Date.now() - t0) / 60000)); btn.textContent = '▶ Zamanlayıcı başlat'; busy(btn, function () { return run('aethrionStudyLog', { minutes: min }).then(function () { toast(min + ' dk kaydedildi', 'success'); return paint(); }); }); return; }
            t0 = Date.now(); btn.textContent = '■ Durdur ve kaydet'; tm = setInterval(function () { if (!alive(b)) { clearInterval(tm); tm = null; return; } var sec = Math.floor((Date.now() - t0) / 1000); clock.textContent = Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }, 1000); });
          on(b, '#qzGo', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionStudyQuiz', { topic: val(b, '#qzTopic'), level: val(b, '#qzLevel'), count: Number(val(b, '#qzN')) }).then(quiz); }); });
        });
      }
      function quiz(q) {
        var i = 0, score = 0, box = b.querySelector('#qzBox');
        function step() {
          if (i >= q.questions.length) {
            box.innerHTML = '<div class="aes-item on"><h3>Sonuç: ' + score + ' / ' + q.questions.length + '</h3><p>' + (score === q.questions.length ? 'Mükemmel! 🎉' : score >= q.questions.length / 2 ? 'İyi gidiyorsun.' : 'Biraz daha çalış, tekrar dene.') + '</p><button class="aes-btn pri" id="qzSave">Puanı kaydet (+' + score * 5 + ' puan)</button></div>';
            on(box, '#qzSave', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionStudyLog', { minutes: 3, xp: score * 5, quiz: true }).then(function () { toast('Puan eklendi', 'success'); return paint(); }); }); }); return;
          }
          var it = q.questions[i];
          box.innerHTML = '<div class="aex-q"><div class="aes-note">Soru ' + (i + 1) + '/' + q.questions.length + ' · ' + esc(q.topic) + '</div><b>' + esc(it.q) + '</b>' + it.options.map(function (o, k) { return '<button class="aex-opt" data-k="' + k + '">' + 'ABCD'[k] + ') ' + esc(o) + '</button>'; }).join('') + '<div id="qzWhy"></div></div>';
          all(box, '.aex-opt').forEach(function (x) { x.onclick = function () { var k = Number(x.getAttribute('data-k')); all(box, '.aex-opt').forEach(function (y) { y.disabled = true; if (Number(y.getAttribute('data-k')) === it.answer) y.classList.add('ok'); }); if (k === it.answer) score++; else x.classList.add('bad'); box.querySelector('#qzWhy').innerHTML = '<p class="aes-note">' + esc(it.why) + '</p><button class="aes-btn pri" id="qzNext">' + (i + 1 < q.questions.length ? 'Sonraki' : 'Bitir') + '</button>'; on(box, '#qzNext', 'click', function () { i++; step(); }); }; });
        }
        step();
      }
      return paint();
    });
  }

  /* ---------------- Takip Kuralları ---------------- */
  function followPanel(label) {
    guard(label, 'Haber, fiyat veya sayfa değişince bildirim al', function (b) {
      function paint() {
        return run('aethrionFollowList').then(function (r) {
          b.innerHTML = wrap('<div class="aes-card"><h3>Yeni takip <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' +
            '<div class="aes-tabs"><button class="aes-tab on" data-k="news">Haber konusu</button><button class="aes-tab" data-k="page">Fiyat / sayfa</button></div>' +
            '<input id="fTitle" maxlength="80" placeholder="Başlık (örn. Yapay zekâ haberleri)" aria-label="Başlık">' +
            '<div id="fNews"><input id="fQuery" maxlength="100" placeholder="Konu / anahtar kelime (örn. OpenAI, dolar kuru, Galatasaray)" aria-label="Konu"></div>' +
            '<div id="fPage" style="display:none;gap:10px;display:none"><input id="fUrl" placeholder="https://… ürün veya sayfa adresi" aria-label="Adres"><input id="fKey" maxlength="60" placeholder="Anahtar ifade (sayının önündeki yazı, örn. Fiyat) — boşsa sayfa değişimi izlenir" aria-label="Anahtar"><div class="aes-row"><select id="fDir" style="max-width:240px"><option value="change">Değer değişince</option><option value="below">Eşiğin altına inince</option><option value="above">Eşiğin üstüne çıkınca</option></select><input id="fTh" type="number" step="any" placeholder="Eşik" style="max-width:140px" aria-label="Eşik"></div></div>' +
            '<div class="aes-row"><label class="aes-note">Kontrol sıklığı</label><select id="fEvery" style="max-width:180px"><option value="60">Saatte bir</option><option value="360" selected>6 saatte bir</option><option value="1440">Günde bir</option></select><button class="aes-btn pri" id="fAdd">Takibi başlat</button></div><p class="aes-note">Haberler Google Haberler’den, sayfalar herkese açık https adreslerinden okunur. En sık kontrol: paketine göre ' + r.minMinutes + ' dk. Giriş gerektiren sayfalar okunamaz.</p></div>' +
            '<div class="aes-card"><h3>Takip ettiklerim</h3>' + (r.items.length ? r.items.map(function (x) { var v = x.lastValue; return '<div class="aes-item"><div class="aes-row"><b class="grow">' + esc(x.title) + '</b><span class="aex-chip">' + (x.kind === 'news' ? 'haber' : 'sayfa') + '</span></div><div class="aes-note">' + (x.kind === 'news' ? 'Konu: ' + esc(x.query) : esc(x.url) + (x.key ? ' · “' + esc(x.key) + '” ' + (x.direction === 'below' ? '≤ ' + x.threshold : x.direction === 'above' ? '≥ ' + x.threshold : 'değişimi') : '')) + ' · her ' + x.everyMin + ' dk</div><div>' + esc(x.lastNote || 'Henüz kontrol edilmedi') + '</div>' + (x.kind === 'news' && Array.isArray(v) ? '<ul style="margin:4px 0 0 18px;padding:0">' + v.slice(0, 4).map(function (n) { return '<li><a href="' + esc(n.link) + '" target="_blank" rel="noopener">' + esc(n.title) + '</a> <span class="aes-note">' + esc(n.source) + '</span></li>'; }).join('') + '</ul>' : '') + (x.kind === 'page' && typeof v === 'number' ? '<div><b>Son değer: ' + v.toLocaleString('tr-TR') + '</b></div>' : '') + '<div class="aes-note">Son kontrol: ' + H.ago(x.lastCheck) + '</div><div class="aes-row"><button class="aes-btn" data-chk="' + x.id + '">Şimdi kontrol et</button><button class="aes-btn bad" data-del="' + x.id + '">Sil</button></div></div>'; }).join('') : '<p class="aes-note">Henüz takip yok.</p>') + '</div>');
          var kind = 'news';
          all(b, '[data-k]').forEach(function (x) { x.onclick = function () { kind = x.getAttribute('data-k'); all(b, '[data-k]').forEach(function (y) { y.classList.toggle('on', y === x); }); b.querySelector('#fNews').style.display = kind === 'news' ? '' : 'none'; b.querySelector('#fPage').style.display = kind === 'page' ? 'grid' : 'none'; }; });
          on(b, '#fAdd', 'click', function (e) { busy(e.currentTarget, function () { var p = { kind: kind, title: val(b, '#fTitle'), everyMin: Number(val(b, '#fEvery')) }; if (kind === 'news') p.query = val(b, '#fQuery'); else { p.url = val(b, '#fUrl'); p.key = val(b, '#fKey'); p.direction = val(b, '#fDir'); p.threshold = val(b, '#fTh') === '' ? undefined : Number(val(b, '#fTh')); } return run('aethrionFollowSave', p).then(function () { toast('Takip başladı; ilk kontrol birkaç dakika içinde yapılır.', 'success'); return paint(); }); }); });
          all(b, '[data-chk]').forEach(function (x) { x.onclick = function () { busy(x, function () { return run('aethrionFollowCheck', { id: x.getAttribute('data-chk') }).then(function (c) { toast(c.note, 'info'); return paint(); }); }); }; });
          all(b, '[data-del]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Takip silinsin mi?')) return; busy(x, function () { return run('aethrionFollowDelete', { id: x.getAttribute('data-del') }).then(paint); }); }; });
        });
      }
      return paint();
    });
  }

  /* ---------------- E-posta Asistanı ---------------- */
  function mailPanel(label) {
    guard(label, 'Gelen e-postayı özetler, cevap taslağı ve toplantı önerisi hazırlar — asla kendi başına göndermez', function (b) {
      b.innerHTML = wrap('<div class="aes-card"><h3>E-postayı yapıştır</h3><textarea id="mlText" style="min-height:160px" placeholder="Gelen e-postanın metnini buraya yapıştır" aria-label="E-posta"></textarea><div class="aes-row"><select id="mlTone" style="max-width:150px"><option value="resmi">Resmi</option><option value="samimi">Samimi</option><option value="kısa">Kısa</option></select><input class="grow" id="mlAv" maxlength="300" placeholder="Müsaitliğin (örn. salı ve çarşamba 14:00-17:00) — isteğe bağlı" aria-label="Müsaitlik"></div><button class="aes-btn pri" id="mlGo">Analiz et ve taslak yaz</button><p class="aes-note">Metin yalnızca bu analiz için yapay zekâya gönderilir, kaydedilmez. Taslağı kendi e-posta uygulamanda gözden geçirip gönderirsin.</p></div><div id="mlOut"></div>');
      on(b, '#mlGo', 'click', function (e) {
        busy(e.currentTarget, function () { return run('aethrionMailAssist', { email: val(b, '#mlText'), tone: val(b, '#mlTone'), availability: val(b, '#mlAv') }).then(function (r) {
          var out = b.querySelector('#mlOut'), subj = 'Re: ';
          out.innerHTML = wrap('<div class="aes-card"><div class="aes-row"><h3 class="grow" style="margin:0">Özet</h3><span class="aex-chip ' + (r.urgency === 'high' ? 'hi' : r.urgency === 'low' ? 'lo' : '') + '">' + ({ high: 'acil', normal: 'normal', low: 'düşük öncelik' }[r.urgency]) + '</span></div><p>' + esc(r.summary) + '</p><p class="aes-note"><b>İstek:</b> ' + esc(r.intent) + '</p>' + (r.actions.length ? '<ul style="margin:0 0 0 18px;padding:0">' + r.actions.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
            '<div class="aes-card"><h3>Cevap taslağı</h3><textarea id="mlReply" style="min-height:150px">' + esc(r.reply) + '</textarea><div class="aes-row"><button class="aes-btn" id="mlCopy">Kopyala</button><a class="aes-btn" id="mlMail" href="#">E-posta uygulamasında aç</a></div></div>' +
            (r.meeting.needed ? '<div class="aes-card"><h3>Toplantı önerisi: ' + esc(r.meeting.title || 'Görüşme') + ' (' + r.meeting.durationMin + ' dk)</h3>' + (r.meeting.slots.length ? r.meeting.slots.map(function (s, i) { return '<div class="aes-row"><b class="grow">' + new Date(s + ':00+03:00').toLocaleString('tr-TR', { dateStyle: 'full', timeStyle: 'short' }) + '</b><button class="aes-btn" data-slot="' + i + '">Takvime ekle (.ics)</button></div>'; }).join('') : '<p class="aes-note">Uygun saat önerilemedi; müsaitliğini yazıp tekrar dene.</p>') + '</div>' : ''));
          on(out, '#mlCopy', 'click', function () { copy(val(out, '#mlReply')); });
          on(out, '#mlMail', 'click', function (ev) { ev.preventDefault(); w.location.href = 'mailto:?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(val(out, '#mlReply')); });
          all(out, '[data-slot]').forEach(function (x) { x.onclick = function () { var s = r.meeting.slots[Number(x.getAttribute('data-slot'))]; download('toplanti.ics', 'text/calendar', ics([{ start: new Date(s + ':00+03:00'), min: r.meeting.durationMin, title: r.meeting.title || 'Görüşme' }])); }; });
        }); });
      });
    });
  }

  /* ---------------- Sunum Üretici ---------------- */
  function deckHtml(deck) {
    var sl = [{ t: deck.title, b: [deck.subtitle || ''], cover: true }].concat(deck.slides.map(function (s) { return { t: s.title, b: s.bullets, n: s.notes }; }));
    return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(deck.title) + '</title><style>*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;background:#0d2c26;color:#06221d}.s{display:none;min-height:100vh;padding:7vw;background:#fff;flex-direction:column;justify-content:center}.s.on{display:flex}.s.cover{background:linear-gradient(135deg,#0d2c26,#006c5c);color:#fff}h1{font:700 clamp(32px,6vw,72px)/1.05 Sora,"DM Sans",Inter,system-ui,sans-serif;margin:0 0 20px;color:inherit}h2{font:700 clamp(28px,4.4vw,54px)/1.1 Sora,"DM Sans",Inter,system-ui,sans-serif;margin:0 0 24px;color:#0d2c26}li{font-size:clamp(18px,2.4vw,30px);line-height:1.5;margin:8px 0}.nav{position:fixed;bottom:14px;right:18px;font:600 13px sans-serif;color:#7dc6b3}.cover p{font-size:clamp(18px,2.4vw,28px);opacity:.85}@media print{.s{display:flex!important;min-height:auto;height:100vh;page-break-after:always}.nav{display:none}}</style></head><body>' +
      sl.map(function (s, i) { return '<section class="s' + (i === 0 ? ' on cover' : '') + '">' + (s.cover ? '<h1>' + esc(s.t) + '</h1><p>' + esc(s.b[0]) + '</p>' : '<h2>' + esc(s.t) + '</h2><ul>' + s.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>') + '</section>'; }).join('') +
      '<div class="nav" id="n"></div><script>var s=document.querySelectorAll(".s"),i=0,n=document.getElementById("n");function g(k){i=Math.max(0,Math.min(s.length-1,k));for(var j=0;j<s.length;j++)s[j].classList.toggle("on",j===i);n.textContent=(i+1)+" / "+s.length}document.addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key===" "||e.key==="PageDown")g(i+1);if(e.key==="ArrowLeft"||e.key==="PageUp")g(i-1)});document.addEventListener("click",function(e){g(e.clientX>innerWidth/2?i+1:i-1)});g(0)<\/script></body></html>';
  }
  function deckMd(deck) { return '# ' + deck.title + '\n\n_' + (deck.subtitle || '') + '_\n\n' + deck.slides.map(function (s, i) { return '## ' + (i + 1) + '. ' + s.title + '\n\n' + s.bullets.map(function (x) { return '- ' + x; }).join('\n') + (s.notes ? '\n\n> Konuşmacı notu: ' + s.notes : ''); }).join('\n\n'); }
  function deckDoc(deck) { return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + esc(deck.title) + '</title></head><body style="font-family:Calibri,Arial"><h1>' + esc(deck.title) + '</h1><p><i>' + esc(deck.subtitle || '') + '</i></p>' + deck.slides.map(function (s, i) { return '<h2>' + (i + 1) + '. ' + esc(s.title) + '</h2><ul>' + s.bullets.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + (s.notes ? '<p><i>Konuşmacı notu: ' + esc(s.notes) + '</i></p>' : ''); }).join('') + '</body></html>'; }
  function deckPanel(label) {
    guard(label, 'Konudan slayt taslağı; HTML sunum, Word, PowerPoint, Markdown ve PDF çıktısı', function (b) {
      var deck = null;
      b.innerHTML = wrap('<div class="aes-card"><h3>Sunum konusu</h3><input id="dkTopic" maxlength="300" placeholder="Örn: Küçük işletmeler için yapay zekâ ile verimlilik" aria-label="Konu"><div class="aes-row"><input class="grow" id="dkAud" maxlength="80" placeholder="Hedef kitle (örn. yatırımcılar, öğrenciler)" aria-label="Kitle"><select id="dkTone" style="max-width:150px"><option>profesyonel</option><option>samimi</option><option>ikna edici</option><option>akademik</option></select><select id="dkN" style="max-width:110px"><option>5</option><option selected>7</option><option>10</option><option>12</option></select></div><textarea id="dkNotes" placeholder="Eklemek istediğin notlar, veriler veya vurgular (isteğe bağlı)" style="min-height:70px"></textarea><button class="aes-btn pri" id="dkGo">Sunumu üret</button><p class="aes-note">Yapay zekâ taslağı hazırlar; sayıları ve iddiaları sunmadan önce kendin doğrula.</p></div><div id="dkOut"></div>');
      function show() {
        var out = b.querySelector('#dkOut');
        out.innerHTML = wrap('<div class="aes-card"><div class="aes-row"><input class="grow" id="dkT" value="' + esc(deck.title) + '" aria-label="Başlık"><input class="grow" id="dkS" value="' + esc(deck.subtitle) + '" aria-label="Alt başlık"></div>' + deck.slides.map(function (s, i) { return '<div class="aex-slide" data-s="' + i + '"><div class="aes-row"><b>' + (i + 1) + '.</b><input class="grow" value="' + esc(s.title) + '" aria-label="Slayt başlığı"><button class="aes-btn bad" data-rm="' + i + '">Sil</button></div><textarea aria-label="Maddeler">' + esc(s.bullets.join('\n')) + '</textarea><input value="' + esc(s.notes) + '" placeholder="Konuşmacı notu" aria-label="Not"></div>'; }).join('') +
          '<div class="aes-row"><button class="aes-btn pri" id="dkHtml">HTML sunum indir</button><button class="aes-btn" id="dkPptx">PowerPoint (.pptx)</button><button class="aes-btn" id="dkDoc">Word (.doc)</button><button class="aes-btn" id="dkMd">Markdown</button><button class="aes-btn" id="dkPdf">PDF / Yazdır</button><button class="aes-btn" id="dkShare">Paylaş</button></div></div>');
        function sync() { deck.title = val(out, '#dkT'); deck.subtitle = val(out, '#dkS'); all(out, '[data-s]').forEach(function (el, i) { var f = el.querySelectorAll('input'); deck.slides[i] = { title: f[0].value, bullets: el.querySelector('textarea').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), notes: f[1].value }; }); }
        all(out, '[data-rm]').forEach(function (x) { x.onclick = function () { sync(); deck.slides.splice(Number(x.getAttribute('data-rm')), 1); show(); }; });
        var slug = function () { return (deck.title || 'sunum').toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').slice(0, 40); };
        on(out, '#dkHtml', 'click', function () { sync(); download(slug() + '.html', 'text/html', deckHtml(deck)); });
        on(out, '#dkDoc', 'click', function () { sync(); download(slug() + '.doc', 'application/msword', deckDoc(deck)); });
        on(out, '#dkMd', 'click', function () { sync(); download(slug() + '.md', 'text/markdown', deckMd(deck)); });
        on(out, '#dkPdf', 'click', function () { sync(); var win = w.open('', '_blank'); if (!win) { toast('Açılır pencereye izin ver.', 'error'); return; } win.document.write(deckHtml(deck)); win.document.close(); setTimeout(function () { try { win.print(); } catch (e) { /* kullanıcı elle yazdırır */ } }, 600); });
        on(out, '#dkShare', 'click', function (e) { sync(); shareNow({ kind: 'deck', deck: deck, title: deck.title }, e.currentTarget); });
        on(out, '#dkPptx', 'click', function (e) { sync(); busy(e.currentTarget, function () { return loadScript('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', function () { return !!w.PptxGenJS; }).then(function () {
          var p = new w.PptxGenJS(); p.layout = 'LAYOUT_WIDE'; var c = p.addSlide(); c.background = { color: '0C2252' }; c.addText(deck.title, { x: .7, y: 2.2, w: 11.9, h: 1.5, fontSize: 40, bold: true, color: 'FFFFFF', fontFace: 'Georgia' }); c.addText(deck.subtitle || '', { x: .7, y: 3.8, w: 11.9, h: .8, fontSize: 20, color: 'F4E9C9' });
          deck.slides.forEach(function (s) { var sl = p.addSlide(); sl.addText(s.title, { x: .7, y: .5, w: 11.9, h: 1, fontSize: 32, bold: true, color: '0C2252', fontFace: 'Georgia' }); sl.addText(s.bullets.map(function (x) { return { text: x, options: { bullet: true, breakLine: true } }; }), { x: .8, y: 1.7, w: 11.7, h: 4.8, fontSize: 22, color: '2D4068', valign: 'top' }); if (s.notes) sl.addNotes(s.notes); });
          return p.writeFile({ fileName: slug() + '.pptx' });
        }); }); });
      }
      on(b, '#dkGo', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionDeckGenerate', { topic: val(b, '#dkTopic'), audience: val(b, '#dkAud'), tone: val(b, '#dkTone'), slides: Number(val(b, '#dkN')), notes: val(b, '#dkNotes') }).then(function (r) { deck = r.deck; show(); }); }); });
    });
  }

  /* ---------------- Hızlı Sor + tarayıcı eklentisi ---------------- */
  function quickPanel(label, preset) {
    guard(label, 'Metni yapıştır; sor, özetle, çevir, açıkla veya düzelt — tarayıcı eklentisiyle her sayfadan', function (b) {
      preset = preset || w.__aethrionQuickPreset || {}; w.__aethrionQuickPreset = null;
      b.innerHTML = wrap('<div class="aes-card"><h3>Hızlı Sor</h3><div class="aes-tabs" id="qkModes">' + [['ask', 'Sor'], ['summarize', 'Özetle'], ['translate', 'Çevir'], ['explain', 'Açıkla'], ['improve', 'Düzelt']].map(function (m) { return '<button class="aes-tab' + (m[0] === (preset.mode || 'ask') ? ' on' : '') + '" data-m="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div><textarea id="qkText" style="min-height:130px" aria-label="Metin" placeholder="Metni veya sorunu yaz">' + esc(preset.text || '') + '</textarea><div class="aes-row"><select id="qkLang" style="max-width:170px;display:none"><option>İngilizce</option><option>Türkçe</option><option>Almanca</option><option>Fransızca</option><option>İspanyolca</option><option>Arapça</option><option>Rusça</option></select><button class="aes-btn pri" id="qkGo">Çalıştır</button></div><div id="qkOut"></div></div>' +
        '<div class="aes-card"><h3>🧩 Tarayıcı eklentisi (Chrome / Edge / Brave)</h3><p>Herhangi bir sayfada metni seç, sağ tıkla: <b>AETHRION’a sor</b>, <b>özetle</b>, <b>çevir</b>, <b>açıkla</b>. Seçim AETHRION’da bu panelde açılır; eklenti hesap bilgisi veya şifre tutmaz.</p><div class="aes-row"><a class="aes-btn pri" href="./aethrion-eklenti.zip" download>Eklentiyi indir (.zip)</a></div><ol class="aes-note" style="margin:0 0 0 18px"><li>ZIP’i bir klasöre çıkar.</li><li>Tarayıcıda <b>chrome://extensions</b> aç, sağ üstten <b>Geliştirici modu</b>’nu aç.</li><li><b>Paketlenmemiş öğe yükle</b> ile çıkardığın klasörü seç.</li></ol></div>');
      var mode = preset.mode || 'ask'; function sh() { b.querySelector('#qkLang').style.display = mode === 'translate' ? '' : 'none'; } sh();
      all(b, '[data-m]').forEach(function (x) { x.onclick = function () { mode = x.getAttribute('data-m'); all(b, '[data-m]').forEach(function (y) { y.classList.toggle('on', y === x); }); sh(); }; });
      function go() { var out = b.querySelector('#qkOut'); out.innerHTML = '<p class="aes-note">Çalışıyor…</p>'; return run('aethrionQuickAsk', { text: val(b, '#qkText'), mode: mode, lang: val(b, '#qkLang') }).then(function (r) { out.innerHTML = '<div class="aes-out">' + esc(r.text) + '</div><div class="aes-row"><button class="aes-btn" id="qkCopy">Kopyala</button></div>'; on(out, '#qkCopy', 'click', function () { copy(r.text); }); }).catch(function (e) { out.innerHTML = '<p class="aes-bad">' + esc(H.msg(e)) + '</p>'; }); }
      on(b, '#qkGo', 'click', function (e) { busy(e.currentTarget, go); });
      if (preset.text && preset.auto) go();
    });
  }

  /* ---------------- Davet ve Bonus Kredi ---------------- */
  function invitePanel(label) {
    guard(label, 'Arkadaşını davet et; ikiniz de bonus yapay zekâ kredisi kazanın', function (b) {
      return run('aethrionInviteMe').then(function (r) {
        var link = w.location.origin + '/?ref=' + r.code;
        b.innerHTML = wrap('<div class="aes-card"><h3>Davet kodun</h3><div class="aex-kpi"><div><b>' + esc(r.code) + '</b><span>kod</span></div><div><b>' + r.invited + '</b><span>davet edilen</span></div><div><b>+' + r.bonusNow + '</b><span>şu an aktif bonus (günlük kredi)</span></div></div><div class="aex-link">' + esc(link) + '</div><div class="aes-row"><button class="aes-btn pri" id="ivCopy">Bağlantıyı kopyala</button>' + (w.navigator.share ? '<button class="aes-btn" id="ivShare">Paylaş</button>' : '') + '</div><p class="aes-note">Davet ettiğin kişi kayıt olup kodu girince ikinize de ' + r.days + ' gün boyunca günlük +' + r.perInvite + ' yapay zekâ kredisi eklenir (en fazla +' + r.cap + '). Kod yalnızca hesabın ilk 14 günü içinde kullanılabilir.</p></div>' +
          (r.canRedeem ? '<div class="aes-card"><h3>Davet kodun var mı?</h3><div class="aes-row"><input class="grow" id="ivCode" maxlength="10" placeholder="Kod" aria-label="Kod"><button class="aes-btn pri" id="ivRedeem">Kullan</button></div></div>' : r.redeemed ? '<div class="aes-card"><p class="aes-ok">✅ Davet kodunu kullandın; bonusun aktif.</p></div>' : ''));
        on(b, '#ivCopy', 'click', function () { copy(link); });
        on(b, '#ivShare', 'click', function () { w.navigator.share({ title: 'AETHRION', text: 'AETHRION’a davetlisin! Kodum: ' + r.code, url: link }).catch(function () {}); });
        on(b, '#ivRedeem', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionInviteRedeem', { code: val(b, '#ivCode') }).then(function (x) { toast('+' + x.bonus + ' günlük kredi ' + x.days + ' gün boyunca eklendi', 'success'); return invitePanel(label); }); }); });
      });
    });
  }

  /* ---------------- Yönetici: özet + büyüme + maliyet bekçisi ---------------- */
  function digestPanel(label) {
    guard(label, 'Günlük özet, büyüme raporu ve maliyet bekçisi', function (b) {
      return Promise.all([run('aethrionDigest'), run('aethrionGrowth', { days: 14 }), run('aethrionCostGuardGet')]).then(function (res) {
        var dg = res[0], gr = res[1], cg = res[2];
        function spark(a) { var m = Math.max.apply(null, a.concat([1])); return '<div class="aex-bars" style="height:46px">' + a.map(function (v, i) { return '<i title="' + gr.days[i] + ': ' + v + '" style="height:' + Math.max(2, Math.round(v / m * 46)) + 'px"></i>'; }).join('') + '</div>'; }
        var K = [['signups', 'Yeni kayıt'], ['aiCredits', 'AI kredisi'], ['payments', 'Ödeme'], ['miniapps', 'Mini uygulama'], ['kbDocs', 'Belge'], ['shares', 'Paylaşım'], ['follows', 'Takip kuralı'], ['plans', 'Plan']];
        b.innerHTML = wrap('<div class="aes-card"><div class="aes-row"><h3 class="grow" style="margin:0">Günlük özet</h3><button class="aes-btn" id="dgCopy">Kopyala</button></div><div class="aes-out">' + esc(dg.text) + '</div><p class="aes-note">Her sabah 07:00’den sonra zamanlanmış tur çalıştığında bu özet bildirim olarak da düşer.</p></div>' +
          '<div class="aes-card"><h3>Büyüme (son 14 gün)</h3><div class="aes-grid">' + K.map(function (k) { var t = gr.trends[k[0]]; return '<div class="aes-item"><div class="aes-note">' + k[1] + '</div><b style="font-size:22px">' + gr.totals[k[0]] + '</b>' + spark(gr.series[k[0]]) + '<div class="aes-note ' + (t > 0 ? 'aex-up' : t < 0 ? 'aex-down' : '') + '">' + (t > 0 ? '▲ ' : t < 0 ? '▼ ' : '• ') + Math.abs(t) + '% (önceki yarıya göre)</div></div>'; }).join('') + '</div><p class="aes-note">' + esc(gr.note) + '</p></div>' +
          '<div class="aes-card"><h3>Maliyet bekçisi</h3><p>Bugün <b>' + cg.today.total + '</b> yapay zekâ kredisi kullanıldı (' + cg.today.users + ' kullanıcı)' + (cg.paused ? ' · <span class="aes-bad"><b>kullanım duraklatıldı</b></span>' : '') + '. Krediler dahili birimdir; sağlayıcı faturanla karşılaştır.</p><div class="aes-row"><label class="aes-note">Günlük eşik (0 = kapalı)</label><input type="number" id="cgLimit" min="0" value="' + cg.limit + '" style="max-width:140px" aria-label="Eşik"><label class="aes-sw"><input type="checkbox" id="cgPause"' + (cg.autoPause ? ' checked' : '') + '><span>Aşılınca otomatik duraklat (yöneticiler hariç)</span></label></div><div class="aes-row"><button class="aes-btn pri" id="cgSave">Kaydet</button>' + (cg.paused ? '<button class="aes-btn" id="cgResume">Duraklatmayı kaldır</button>' : '') + '</div></div>');
        on(b, '#dgCopy', 'click', function () { copy(dg.text); });
        on(b, '#cgSave', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionCostGuardSet', { limit: Number(val(b, '#cgLimit')), autoPause: b.querySelector('#cgPause').checked }).then(function () { toast('Kaydedildi', 'success'); return digestPanel(label); }); }); });
        on(b, '#cgResume', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionCostGuardSet', { limit: Number(val(b, '#cgLimit')), autoPause: b.querySelector('#cgPause').checked, resume: true }).then(function () { return digestPanel(label); }); }); });
      });
    });
  }

  /* ---------------- Yönetici: destek gelen kutusu ---------------- */
  function supportPanel(label) {
    guard(label, 'İletişim formundan gelen mesajlar; taslak yanıt hazırla, sen onaylayınca gönderilir', function (b) {
      var st = 'open';
      function paint() {
        return run('aethrionSupportList', { status: st }).then(function (r) {
          b.innerHTML = wrap('<div class="aes-card"><div class="aes-tabs">' + [['open', 'Açık (' + r.open + ')'], ['answered', 'Yanıtlanan'], ['closed', 'Kapalı']].map(function (t) { return '<button class="aes-tab' + (t[0] === st ? ' on' : '') + '" data-st="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + (r.canSend ? '' : '<p class="aes-warn">E-posta gönderimi (Resend) yapılandırılmamış; taslağı kopyalayıp kendi e-postandan gönder.</p>') + '</div>' +
            (r.items.length ? r.items.map(function (m) { return '<div class="aes-card" data-m="' + m.id + '"><div class="aes-row"><b class="grow">' + esc(m.subject) + '</b><span class="aes-note">' + H.ago(m.createdAt) + '</span></div><div class="aes-note">' + esc(m.name) + ' · ' + esc(m.email) + '</div><div class="aes-out">' + esc(m.message) + '</div>' + (st === 'answered' ? '<p class="aes-note">Gönderilen yanıt (' + H.ago(m.answeredAt) + '):</p><div class="aes-out">' + esc(m.reply) + '</div>' : '<textarea data-r placeholder="Cevap metni — “Taslak yaz”a bas veya kendin yaz">' + esc(m.reply || m.draft) + '</textarea><div class="aes-row"><select data-tone style="max-width:130px"><option value="resmi">Resmi</option><option value="samimi">Samimi</option></select><button class="aes-btn" data-dr="' + m.id + '">Taslak yaz (AI)</button><button class="aes-btn" data-cp="' + m.id + '">Kopyala</button>' + (r.canSend ? '<button class="aes-btn pri" data-send="' + m.id + '">Onayla ve gönder</button>' : '') + '<button class="aes-btn" data-cl="' + m.id + '">Kapat</button></div>') + '</div>'; }).join('') : '<div class="aes-card"><p class="aes-note">Bu listede mesaj yok. Mesajlar iletişim sayfasındaki formdan gelir.</p></div>'));
          all(b, '[data-st]').forEach(function (x) { x.onclick = function () { st = x.getAttribute('data-st'); paint(); }; });
          all(b, '[data-dr]').forEach(function (x) { x.onclick = function () { var c = x.closest('[data-m]'); busy(x, function () { return run('aethrionSupportDraft', { id: x.getAttribute('data-dr'), tone: val(c, '[data-tone]') }).then(function (d2) { c.querySelector('[data-r]').value = d2.draft; }); }); }; });
          all(b, '[data-cp]').forEach(function (x) { x.onclick = function () { copy(val(x.closest('[data-m]'), '[data-r]')); }; });
          all(b, '[data-send]').forEach(function (x) { x.onclick = function () { var c = x.closest('[data-m]'); if (!w.confirm('Bu cevap gönderene e-posta olarak gönderilsin mi?')) return; busy(x, function () { return run('aethrionSupportReply', { id: x.getAttribute('data-send'), reply: val(c, '[data-r]'), send: true }).then(function () { toast('Gönderildi', 'success'); return paint(); }); }); }; });
          all(b, '[data-cl]').forEach(function (x) { x.onclick = function () { busy(x, function () { return run('aethrionSupportClose', { id: x.getAttribute('data-cl') }).then(paint); }); }; });
        });
      }
      return paint();
    });
  }

  /* ---------------- Yönetici: kötüye kullanım tarayıcısı ---------------- */
  function abusePanel(label) {
    guard(label, 'Şüpheli kayıt kalıpları ve aşırı kullanım; karar sende', function (b) {
      function paint() {
        b.innerHTML = wrap('<div class="aes-card"><h3>Tarama</h3><p>Son 3 gündeki kayıtları (tek kullanımlık e-posta, aynı alandan toplu kayıt, ardışık kullanıcı adı kalıpları) ve bugünkü aşırı kullanımı tarar. Hesaplara otomatik işlem uygulanmaz; yalnızca işaretlersin veya yok sayarsın.</p><button class="aes-btn pri" id="abGo">Taramayı çalıştır</button></div><div id="abOut"></div>');
        on(b, '#abGo', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionAbuseScan').then(function (r) {
          var out = b.querySelector('#abOut');
          out.innerHTML = wrap('<div class="aes-card"><h3>' + r.items.length + ' bulgu <small class="aes-note">(' + r.scanned + ' yeni hesap tarandı)</small></h3>' + (r.items.length ? r.items.map(function (f) { return '<div class="aes-item"><div class="aes-row"><b class="grow">' + esc(f.label) + '</b><span class="aex-chip ' + (f.severity === 'yüksek' ? 'hi' : f.severity === 'bilgi' ? 'lo' : '') + '">' + esc(f.severity) + '</span>' + (f.status === 'flagged' ? '<span class="aex-chip hi">işaretli</span>' : '') + '</div><div>' + esc(f.reason) + '</div><div class="aes-note">ID: ' + esc(f.userId) + '</div><div class="aes-row"><button class="aes-btn" data-a="flag:' + f.userId + '">İşaretle</button><button class="aes-btn" data-a="dismiss:' + f.userId + '">Yok say</button></div></div>'; }).join('') : '<p class="aes-ok">Şüpheli bir kalıp bulunmadı. ✅</p>') + '</div>');
          all(out, '[data-a]').forEach(function (x) { x.onclick = function () { var a = x.getAttribute('data-a').split(':'); busy(x, function () { return run('aethrionAbuseAct', { action: a[0], userId: a[1] }).then(function () { toast(a[0] === 'flag' ? 'İşaretlendi' : 'Yok sayıldı', 'success'); x.closest('.aes-item').style.opacity = '.4'; }); }); }; });
        }); }); });
      }
      paint();
    });
  }

  /* ---------------- Yönetici: sürüm notu yazıcısı ---------------- */
  function releasePanel(label) {
    guard(label, 'Değişiklik listesinden kullanıcıya dönük sürüm notu ve blog taslağı', function (b) {
      b.innerHTML = wrap('<div class="aes-card"><h3>Değişiklikler</h3><div class="aes-row"><input id="rnVer" maxlength="30" placeholder="Sürüm (örn. 2.1)" style="max-width:160px" aria-label="Sürüm"></div><textarea id="rnText" style="min-height:170px" placeholder="git log çıktısını veya madde madde yaptığın değişiklikleri yapıştır" aria-label="Değişiklikler"></textarea><button class="aes-btn pri" id="rnGo">Sürüm notunu yaz</button><p class="aes-note">Terminalde <code>git log --oneline -30</code> çıktısını yapıştırabilirsin.</p></div><div id="rnOut"></div>');
      on(b, '#rnGo', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionReleaseNotes', { commits: val(b, '#rnText'), version: val(b, '#rnVer') }).then(function (r) {
        var md = '# ' + r.title + '\n\n' + r.intro + '\n\n' + r.items.map(function (i) { return '- **' + i.tag + ':** ' + i.text; }).join('\n'), out = b.querySelector('#rnOut');
        out.innerHTML = wrap('<div class="aes-card"><h3>' + esc(r.title) + '</h3><p>' + esc(r.intro) + '</p>' + r.items.map(function (i) { return '<div><span class="aex-chip ' + (i.tag === 'YENİ' ? 'ok' : i.tag === 'DÜZELTME' ? 'hi' : '') + '">' + i.tag + '</span> ' + esc(i.text) + '</div>'; }).join('') + '<div class="aes-row"><button class="aes-btn" id="rnCopy">Sürüm notunu kopyala</button></div></div><div class="aes-card"><h3>Blog taslağı</h3><div class="aes-out">' + esc(r.blog) + '</div><button class="aes-btn" id="rnBlog">Blog taslağını kopyala</button></div>');
        on(out, '#rnCopy', 'click', function () { copy(md); }); on(out, '#rnBlog', 'click', function () { copy(r.blog); });
      }); }); });
    });
  }


  /* ---------------- Yönetici: Kullanıcı Yönetimi (beta/paket hediye/admin/engel/listeler) ---------------- */
  var ROLE_TR = { user: 'Kullanıcı', beta: 'Beta', admin: 'Admin', founder: 'Kurucu', moderator: 'Moderatör' };
  var PLAN_TR = { free: 'Ücretsiz', pro: 'Pro', team: 'Takım' };
  function me() { var u = H.user(); return { id: u && u.id, email: u && String(u.get('email') || '').toLowerCase(), role: (u && u.get('role')) || 'user' }; }
  function emailOk(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function userMgmtPanel(label) {
    guard(label, 'Kullanıcılar, beta ve paket hediyeleri, rol atama, engelleme ve listeler', function (b) {
      var M = me(), founder = M.role === 'founder', tab = 'users', cache = null, shown = 100;
      if (M.role !== 'admin' && !founder) throw new Error('Bu panel yalnızca kurucu veya admin içindir.');
      var TABS = [['users', '👥 Tüm kullanıcılar'], ['roles', '🎁 Rol ve hediye'], ['beta', '🧪 Beta listesi'], ['banned', '🚫 Engelliler'], ['notify', '📣 Bildirim']];
      if (founder) TABS.splice(2, 0, ['admins', '👑 Adminler'], ['mods', '🎨 Moderatörler'], ['teams', '🏷️ Takımlar']);
      function head() { return '<div class="aes-card"><div class="aes-tabs">' + TABS.map(function (t) { return '<button class="aes-tab' + (t[0] === tab ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>'; }
      function mount(inner) {
        b.innerHTML = wrap(head() + inner);
        all(b, '[data-tab]').forEach(function (x) { x.onclick = function () { tab = x.getAttribute('data-tab'); render(); }; });
      }
      function listRows(rows, extra) {
        if (!rows.length) return '<p class="aes-note">Bu listede kimse yok.</p>';
        return '<table class="aes-tbl"><thead><tr><th>E-posta</th><th>Ad</th><th></th></tr></thead><tbody>' + rows.map(function (u) { return '<tr><td>' + esc(u.email) + '</td><td>' + esc(u.name) + '</td><td>' + (extra ? extra(u) : '') + '</td></tr>'; }).join('') + '</tbody></table>';
      }
      function act(btn, fn, okMsg, after) { return busy(btn, function () { return fn().then(function (r) { toast((r && r.message) || okMsg || 'Tamam', 'success'); cache = null; return (after || render)(); }); }); }
      function offer(email, role) { if (!emailOk(email)) return Promise.reject(new Error('Geçerli bir e-posta yaz.')); return run('sendRoleRequest', { email: email, role: role }); }
      function gift(email, pkg) { if (!emailOk(email)) return Promise.reject(new Error('Geçerli bir e-posta yaz.')); return run('sendGiftRequest', { email: email, packageType: pkg }); }
      function ban(email) { if (!w.confirm(email + ' engellensin mi?')) return Promise.reject(new Error('Vazgeçildi.')); return run('banUser', { targetEmail: email }); }
      function unban(email) { return run('unbanUser', { targetEmail: email }); }
      function users() { return cache ? Promise.resolve(cache) : run('getAllUsers').then(function (r) { cache = Array.isArray(r) ? r : (r && r.users) || []; return cache; }); }

      function viewUsers() {
        return users().then(function (list) {
          var q = (b.querySelector('#umQ') ? val(b, '#umQ') : '').trim().toLowerCase(), rf = b.querySelector('#umR') ? val(b, '#umR') : '', pf = b.querySelector('#umP') ? val(b, '#umP') : '', bf = b.querySelector('#umB') ? val(b, '#umB') : '';
          var f = list.filter(function (u) { return (!q || String(u.email).toLowerCase().indexOf(q) !== -1 || String(u.name).toLowerCase().indexOf(q) !== -1) && (!rf || u.role === rf) && (!pf || u.plan === pf) && (!bf || (bf === 'ban' ? u.isBanned : !u.isBanned)); });
          var cnt = { beta: 0, admin: 0, banned: 0, pro: 0 }; list.forEach(function (u) { if (u.role === 'beta') cnt.beta++; if (u.role === 'admin') cnt.admin++; if (u.isBanned) cnt.banned++; if (u.plan !== 'free') cnt.pro++; });
          mount('<div class="aes-card"><div class="aex-kpi"><div><b>' + list.length + '</b><span>toplam kullanıcı</span></div><div><b>' + cnt.beta + '</b><span>beta</span></div><div><b>' + cnt.admin + '</b><span>admin</span></div><div><b>' + cnt.pro + '</b><span>ücretli paket</span></div><div><b>' + cnt.banned + '</b><span>engelli</span></div></div></div>' +
            '<div class="aes-card"><div class="aes-row"><input class="grow" id="umQ" placeholder="E-posta veya ad ara" value="' + esc(q) + '" aria-label="Ara"><select id="umR" style="max-width:140px" aria-label="Rol"><option value="">Tüm roller</option>' + Object.keys(ROLE_TR).map(function (k) { return '<option value="' + k + '"' + (rf === k ? ' selected' : '') + '>' + ROLE_TR[k] + '</option>'; }).join('') + '</select><select id="umP" style="max-width:130px" aria-label="Paket"><option value="">Tüm paketler</option><option value="free"' + (pf === 'free' ? ' selected' : '') + '>Ücretsiz</option><option value="pro"' + (pf === 'pro' ? ' selected' : '') + '>Pro</option><option value="team"' + (pf === 'team' ? ' selected' : '') + '>Takım</option></select><select id="umB" style="max-width:130px" aria-label="Durum"><option value="">Tüm durumlar</option><option value="ok"' + (bf === 'ok' ? ' selected' : '') + '>Aktif</option><option value="ban"' + (bf === 'ban' ? ' selected' : '') + '>Engelli</option></select><button class="aes-btn" id="umRef">Yenile</button></div>' +
            '<p class="aes-note">' + f.length + ' sonuç' + (f.length > shown ? ' (ilk ' + shown + ' gösteriliyor)' : '') + '</p>' +
            '<table class="aes-tbl"><thead><tr><th>Kullanıcı</th><th>Rol</th><th>Paket</th><th>Puan</th><th>Kayıt</th><th>İşlem</th></tr></thead><tbody>' + f.slice(0, shown).map(function (u, i) {
              var self = u.email && String(u.email).toLowerCase() === M.email, prot = !founder && (u.role === 'admin' || u.role === 'founder');
              return '<tr><td><b>' + esc(u.name) + '</b><br><span class="aes-note">' + esc(u.email) + '</span></td><td><span class="aex-chip ' + (u.role === 'founder' || u.role === 'admin' ? 'hi' : u.role === 'beta' ? 'ok' : 'lo') + '">' + esc(ROLE_TR[u.role] || u.role) + '</span>' + (u.isBanned ? ' <span class="aex-chip hi">engelli</span>' : '') + '</td><td>' + esc(PLAN_TR[u.plan] || u.plan) + '</td><td>' + (Number(u.points) || 0) + '</td><td class="aes-note">' + (u.createdAt ? H.ago(u.createdAt.iso || u.createdAt) : '') + '</td><td>' + (self ? '<span class="aes-note">sen</span>' : '<div class="aes-row">' + (prot ? '' : (u.isBanned ? '<button class="aes-btn" data-un="' + i + '">Engeli kaldır</button>' : '<button class="aes-btn bad" data-bn="' + i + '">Engelle</button>')) + '<button class="aes-btn" data-gf="' + i + '">Hediye</button>' + (u.role === 'user' ? '<button class="aes-btn" data-bt="' + i + '">Beta</button>' : '') + (founder ? '<button class="aes-btn" data-ed="' + i + '">Düzenle</button>' : '') + '</div>') + '</td></tr>';
            }).join('') + '</tbody></table>' + (f.length > shown ? '<button class="aes-btn" id="umMore">Daha fazla göster</button>' : '') + '</div>');
          var qi = b.querySelector('#umQ'); if (qi) { qi.oninput = function () { var pos = qi.selectionStart; shown = 100; viewUsers().then(function () { var n = b.querySelector('#umQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* imleç ayarı desteklenmiyor */ } } }); }; }
          ['#umR', '#umP', '#umB'].forEach(function (s) { on(b, s, 'change', function () { shown = 100; viewUsers(); }); });
          on(b, '#umRef', 'click', function (e) { cache = null; busy(e.currentTarget, viewUsers); });
          on(b, '#umMore', 'click', function () { shown += 200; viewUsers(); });
          all(b, '[data-bn]').forEach(function (x) { x.onclick = function () { var u = f[Number(x.getAttribute('data-bn'))]; act(x, function () { return ban(u.email); }, 'Engellendi', viewUsers); }; });
          all(b, '[data-un]').forEach(function (x) { x.onclick = function () { var u = f[Number(x.getAttribute('data-un'))]; act(x, function () { return unban(u.email); }, 'Engel kaldırıldı', viewUsers); }; });
          all(b, '[data-bt]').forEach(function (x) { x.onclick = function () { var u = f[Number(x.getAttribute('data-bt'))]; act(x, function () { return offer(u.email, 'beta'); }, 'Beta teklifi gönderildi', viewUsers); }; });
          all(b, '[data-gf]').forEach(function (x) { x.onclick = function () { var u = f[Number(x.getAttribute('data-gf'))], p = (w.prompt('Hediye paket: pro veya team yaz', 'pro') || '').trim().toLowerCase(); if (!p) return; act(x, function () { if (p !== 'pro' && p !== 'team') return Promise.reject(new Error('Paket pro veya team olmalı.')); return gift(u.email, p); }, 'Hediye teklifi gönderildi', viewUsers); }; });
          all(b, '[data-ed]').forEach(function (x) { x.onclick = function () { var u = f[Number(x.getAttribute('data-ed'))], row = x.closest('tr');
            row.innerHTML = '<td colspan="6"><div class="aes-item"><b>' + esc(u.email) + '</b> — doğrudan değiştir (onay beklemez)<div class="aes-row"><select id="edR">' + Object.keys(ROLE_TR).map(function (k) { return '<option value="' + k + '"' + (u.role === k ? ' selected' : '') + '>' + ROLE_TR[k] + '</option>'; }).join('') + '</select><button class="aes-btn pri" id="edRS">Rolü uygula</button><select id="edP"><option value="free"' + (u.plan === 'free' ? ' selected' : '') + '>Ücretsiz</option><option value="pro"' + (u.plan === 'pro' ? ' selected' : '') + '>Pro</option><option value="team"' + (u.plan === 'team' ? ' selected' : '') + '>Takım</option></select><button class="aes-btn pri" id="edPS">Paketi uygula</button><button class="aes-btn" id="edC">Kapat</button></div></div></td>';
            on(row, '#edC', 'click', viewUsers);
            on(row, '#edRS', 'click', function (e) { var r = val(row, '#edR'); if (r === 'founder' && !w.confirm('Kurucu rolü verilsin mi? Bu yüksek yetkidir.')) return; act(e.currentTarget, function () { return run('setUserRole', { email: u.email, role: r }); }, 'Rol güncellendi', viewUsers); });
            on(row, '#edPS', 'click', function (e) { act(e.currentTarget, function () { return run('setUserPlan', { email: u.email, plan: val(row, '#edP') }); }, 'Paket güncellendi', viewUsers); }); }; });
        });
      }

      function viewRoles() {
        mount('<div class="aes-card"><h3>E-posta ile ata / hediye et</h3><p class="aes-note">Teklifler kullanıcının Gelen Kutusu’na düşer; kabul edince rol veya paket etkinleşir.</p><input id="rlMail" type="email" placeholder="Kullanıcının e-postası" aria-label="E-posta">' +
          '<div class="aes-row"><button class="aes-btn pri" id="rlBeta">🔬 Beta teklifi gönder</button></div>' +
          '<div class="aes-row"><select id="rlPkg" style="max-width:200px" aria-label="Paket"><option value="pro">🌟 Pro paket</option><option value="team">👥 Takım paketi</option></select><button class="aes-btn pri" id="rlGift">🎁 Paket hediye et</button></div>' +
          '<div class="aes-row"><button class="aes-btn" id="rlMod">🎨 Moderatör teklifi gönder</button>' + (founder ? '<button class="aes-btn" id="rlAdm">⚙️ Admin teklifi gönder</button>' : '') + '</div>' +
          (founder ? '<p class="aes-note" style="margin-top:10px">Kurucu doğrudan işlemleri (onay beklemez):</p><div class="aes-row"><button class="aes-btn" id="rlAdmNow">Hemen admin yap</button><button class="aes-btn" id="rlModNow">Hemen moderatör yap</button><button class="aes-btn" id="rlModOff">Moderatörlüğü kaldır</button><button class="aes-btn" id="rlBetaNow">Hemen beta yap</button><button class="aes-btn bad" id="rlUser">Rolü kullanıcıya düşür</button></div>' : '') + '</div>' +
          '<div class="aes-card"><h3>Engelle / engeli kaldır</h3><input id="rlBan" type="email" placeholder="E-posta" aria-label="E-posta"><div class="aes-row"><button class="aes-btn bad" id="rlBanGo">🚫 Engelle</button><button class="aes-btn" id="rlUnGo">🔓 Engeli kaldır</button></div><p class="aes-note">Engellenen hesap giriş yapamaz. Admin, admin/kurucu hesaplarını engelleyemez.</p></div>');
        var mail = function () { return val(b, '#rlMail').trim().toLowerCase(); };
        function bind(id, fn, ok) { on(b, id, 'click', function (e) { act(e.currentTarget, fn, ok, viewRoles); }); }
        bind('#rlBeta', function () { return offer(mail(), 'beta'); }, 'Beta teklifi gönderildi');
        bind('#rlGift', function () { return gift(mail(), val(b, '#rlPkg')); }, 'Hediye teklifi gönderildi');
        bind('#rlMod', function () { return offer(mail(), 'moderator'); }, 'Moderatör teklifi gönderildi');
        bind('#rlAdm', function () { return offer(mail(), 'admin'); }, 'Admin teklifi gönderildi');
        function direct(id, fn, q, ok) { on(b, id, 'click', function (e) { if (!emailOk(mail())) { toast('Geçerli bir e-posta yaz.', 'error'); return; } if (!w.confirm(q + '\n' + mail())) return; act(e.currentTarget, fn, ok, viewRoles); }); }
        direct('#rlAdmNow', function () { return run('assignAdmin', { email: mail() }); }, 'Admin yapılsın mı?', 'Admin yapıldı');
        direct('#rlModNow', function () { return run('assignModeratorByEmail', { email: mail() }); }, 'Moderatör yapılsın mı?', 'Moderatör yapıldı');
        direct('#rlModOff', function () { return run('removeModerator', { email: mail() }); }, 'Moderatörlük kaldırılsın mı?', 'Moderatörlük kaldırıldı');
        direct('#rlBetaNow', function () { return run('setUserRole', { email: mail(), role: 'beta' }); }, 'Beta yapılsın mı?', 'Beta yapıldı');
        direct('#rlUser', function () { return run('setUserRole', { email: mail(), role: 'user' }); }, 'Rolü kullanıcıya düşürülsün mü?', 'Rol güncellendi');
        on(b, '#rlBanGo', 'click', function (e) { var m = val(b, '#rlBan').trim().toLowerCase(); act(e.currentTarget, function () { return emailOk(m) ? ban(m) : Promise.reject(new Error('Geçerli bir e-posta yaz.')); }, 'Engellendi', viewRoles); });
        on(b, '#rlUnGo', 'click', function (e) { var m = val(b, '#rlBan').trim().toLowerCase(); act(e.currentTarget, function () { return emailOk(m) ? unban(m) : Promise.reject(new Error('Geçerli bir e-posta yaz.')); }, 'Engel kaldırıldı', viewRoles); });
        return Promise.resolve();
      }

      function viewSimple(fn, title, rowAct) {
        return run(fn).then(function (r) {
          var rows = Array.isArray(r) ? r : (r && r.moderators) || [];
          mount('<div class="aes-card"><h3>' + title + ' <small class="aes-note">(' + rows.length + ')</small></h3>' + listRows(rows, rowAct && function (u) { return rowAct(u); }) + '</div>');
          all(b, '[data-ra]').forEach(function (x) { x.onclick = function () { var a = x.getAttribute('data-ra').split('|'); act(x, function () { return rowAct.run(a[0], a[1]); }, rowAct.ok, render); }; });
        });
      }
      function attach(fnLabel, cls, kind, runner, ok) { var f = function (u) { return '<button class="aes-btn ' + cls + '" data-ra="' + kind + '|' + esc(u.email) + '">' + fnLabel + '</button>'; }; f.run = runner; f.ok = ok; return f; }

      function viewNotify() {
        mount('<div class="aes-card"><h3>📝 Blog bildirimi</h3><input id="bnS" maxlength="160" placeholder="Başlık" aria-label="Başlık"><textarea id="bnM" maxlength="4000" placeholder="Abonelere gidecek mesaj" aria-label="Mesaj"></textarea><button class="aes-btn pri" id="bnGo">Abonelere gönder</button></div>' +
          '<div class="aes-card"><h3>⚡ Sistem güncellemesi bildirimi</h3><input id="snV" maxlength="40" placeholder="Sürüm (örn. 2.1)" aria-label="Sürüm"><textarea id="snC" maxlength="4000" placeholder="Değişiklikler" aria-label="Değişiklikler"></textarea><button class="aes-btn pri" id="snGo">Abonelere gönder</button><p class="aes-note">Metin yazmak için “Sürüm Notu Yazıcısı” panelini kullanabilirsin.</p></div>');
        on(b, '#bnGo', 'click', function (e) { if (!w.confirm('Bu bildirim tüm abonelere gönderilsin mi?')) return; busy(e.currentTarget, function () { return run('sendBlogUpdateToSubscribers', { subject: val(b, '#bnS').trim(), message: val(b, '#bnM').trim() }).then(function (r) { toast('Gönderildi: ' + (r.sentCount || 0) + ' alıcı', 'success'); }); }); });
        on(b, '#snGo', 'click', function (e) { if (!w.confirm('Bu bildirim tüm abonelere gönderilsin mi?')) return; busy(e.currentTarget, function () { return run('sendSystemUpdateToSubscribers', { version: val(b, '#snV').trim(), changes: val(b, '#snC').trim() }).then(function (r) { toast('Gönderildi: ' + (r.sentCount || 0) + ' alıcı', 'success'); }); }); });
        return Promise.resolve();
      }

      function render() {
        mount('<div class="aes-card"><p class="aes-note">Yükleniyor…</p></div>');
        var p;
        if (tab === 'users') p = viewUsers();
        else if (tab === 'roles') p = viewRoles();
        else if (tab === 'beta') p = viewSimple('getBetas', '🧪 Beta kullanıcılar', founder ? attach('Betadan çıkar', 'bad', 'beta', function (k, e) { return run('setUserRole', { email: e, role: 'user' }); }, 'Beta kaldırıldı') : null);
        else if (tab === 'banned') p = viewSimple('getBannedUsers', '🚫 Engelli kullanıcılar', attach('Engeli kaldır', '', 'ban', function (k, e) { return unban(e); }, 'Engel kaldırıldı'));
        else if (tab === 'admins') p = viewSimple('getAdmins', '👑 Adminler', attach('Adminlikten çıkar', 'bad', 'adm', function (k, e) { if (!w.confirm(e + ' adminlikten çıkarılsın mı?')) return Promise.reject(new Error('Vazgeçildi.')); return run('setUserRole', { email: e, role: 'user' }); }, 'Adminlik kaldırıldı'));
        else if (tab === 'mods') p = viewSimple('getModerators', '🎨 Moderatörler', attach('Moderatörlüğü kaldır', 'bad', 'mod', function (k, e) { return run('removeModerator', { email: e }); }, 'Moderatörlük kaldırıldı'));
        else if (tab === 'teams') p = run('getAllTeams').then(function (r) { var rows = Array.isArray(r) ? r : []; mount('<div class="aes-card"><h3>🏷️ Tüm takımlar <small class="aes-note">(' + rows.length + ')</small></h3>' + (rows.length ? '<table class="aes-tbl"><thead><tr><th>Takım</th><th>Kod</th><th>Sahip</th><th>Üye</th></tr></thead><tbody>' + rows.map(function (t) { return '<tr><td>' + esc(t.name) + '</td><td>' + esc(t.code) + '</td><td>' + esc(t.owner) + '</td><td>' + (Number(t.memberCount) || 0) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="aes-note">Takım yok.</p>') + '</div>'); });
        else p = viewNotify();
        return Promise.resolve(p).catch(function (e) { mount('<div class="aes-card"><p class="aes-bad">' + esc(H.msg(e)) + '</p></div>'); });
      }
      return render();
    });
  }


  /* ---------------- Kurucu: Anket Yönetimi / Admin+Kurucu: Duyuru Yönetimi ---------------- */
  function pollPanel(label) {
    guard(label, 'Anket oluştur, düzenle veya sil; sonuçları canlı gör', function (b) {
      if (me().role !== 'founder') throw new Error('Anket yönetimi yalnızca kurucu içindir.');
      function paint() {
        return run('getActivePoll').then(function (p) {
          var opts = (p && p.options) || [], votes = (p && p.votes) || [], total = votes.reduce(function (a, v) { return a + (Number(v) || 0); }, 0);
          b.innerHTML = wrap('<div class="aes-card"><h3>Aktif anket</h3>' + (p ? '<b>' + esc(p.question) + '</b>' + opts.map(function (o, i) { var v = Number(votes[i]) || 0; return '<div class="aes-note" style="margin-top:8px">' + esc(o) + ' — ' + v + ' oy (' + (total ? Math.round(v / total * 100) : 0) + '%)</div>' + H.bar(v, total || 1); }).join('') + '<p class="aes-note">Toplam ' + total + ' oy' + (p.end_date ? ' · bitiş ' + new Date(p.end_date.iso || p.end_date).toLocaleDateString('tr-TR') : '') + '</p><div class="aes-row"><button class="aes-btn" id="plEdit">Soruyu düzenle</button><button class="aes-btn bad" id="plDel">Anketi sil</button></div>' : '<p class="aes-note">Şu an aktif anket yok.</p>') + '</div>' +
            '<div class="aes-card"><h3>Yeni anket</h3><p class="aes-note">Yeni anket oluşturulunca önceki aktif anket kapanır.</p><input id="plQ" maxlength="200" placeholder="Anket sorusu" aria-label="Soru"><div id="plOpts"><input maxlength="80" placeholder="Seçenek 1" aria-label="Seçenek 1"><input maxlength="80" placeholder="Seçenek 2" aria-label="Seçenek 2"></div><div class="aes-row"><button class="aes-btn" id="plAdd">➕ Seçenek ekle</button><select id="plD" style="max-width:150px" aria-label="Süre"><option value="1">1 gün</option><option value="3">3 gün</option><option value="7" selected>1 hafta</option><option value="30">30 gün</option></select><button class="aes-btn pri" id="plGo">Anketi yayınla</button></div></div>');
          on(b, '#plAdd', 'click', function () { var h = b.querySelector('#plOpts'), n = h.querySelectorAll('input').length; if (n >= 8) { toast('En fazla 8 seçenek.', 'error'); return; } var i = d.createElement('input'); i.maxLength = 80; i.placeholder = 'Seçenek ' + (n + 1); i.setAttribute('aria-label', 'Seçenek ' + (n + 1)); h.appendChild(i); });
          on(b, '#plGo', 'click', function (e) { var o = all(b, '#plOpts input').map(function (i) { return i.value.trim(); }).filter(Boolean); busy(e.currentTarget, function () { return run('createPoll', { question: val(b, '#plQ').trim(), options: o, duration: Number(val(b, '#plD')) }).then(function () { toast('Anket yayında', 'success'); return paint(); }); }); });
          on(b, '#plDel', 'click', function (e) { if (!w.confirm('Anket silinsin mi?')) return; busy(e.currentTarget, function () { return run('deletePoll', { pollId: p.id }).then(paint); }); });
          on(b, '#plEdit', 'click', function (e) { var q = w.prompt('Yeni soru metni:', p.question); if (!q || !q.trim()) return; busy(e.currentTarget, function () { return run('editPoll', { pollId: p.id, question: q.trim() }).then(paint); }); });
        });
      }
      return paint();
    });
  }
  function annPanel(label) {
    guard(label, 'Duyuru yayınla, düzenle veya sil', function (b) {
      var M = me(); if (M.role !== 'admin' && M.role !== 'founder') throw new Error('Duyuru yönetimi yalnızca kurucu veya admin içindir.');
      function paint() {
        return run('getAnnouncements').then(function (list) {
          list = Array.isArray(list) ? list : [];
          b.innerHTML = wrap('<div class="aes-card"><h3>Yeni duyuru</h3><input id="anT" maxlength="140" placeholder="Başlık" aria-label="Başlık"><textarea id="anC" maxlength="5000" placeholder="İçerik" aria-label="İçerik"></textarea><button class="aes-btn pri" id="anGo">📢 Yayınla</button></div><div class="aes-card"><h3>Yayındaki duyurular <small class="aes-note">(son 10)</small></h3>' + (list.length ? list.map(function (a, i) { return '<div class="aes-item"><b>' + esc(a.title) + '</b><div class="aes-note">' + esc(a.created_by || '') + ' · ' + H.ago(a.createdAt && a.createdAt.iso || a.createdAt) + '</div><div style="white-space:pre-wrap">' + esc(a.content) + '</div><div class="aes-row"><button class="aes-btn" data-ed="' + i + '">Düzenle</button><button class="aes-btn bad" data-dl="' + i + '">Sil</button></div></div>'; }).join('') : '<p class="aes-note">Duyuru yok.</p>') + '</div>');
          on(b, '#anGo', 'click', function (e) { busy(e.currentTarget, function () { return run('addAnnouncement', { title: val(b, '#anT').trim(), content: val(b, '#anC').trim() }).then(function () { toast('Yayınlandı', 'success'); return paint(); }); }); });
          all(b, '[data-dl]').forEach(function (x) { x.onclick = function () { if (!w.confirm('Duyuru silinsin mi?')) return; busy(x, function () { return run('deleteAnnouncement', { announcementId: list[Number(x.getAttribute('data-dl'))].id }).then(paint); }); }; });
          all(b, '[data-ed]').forEach(function (x) { x.onclick = function () { var a = list[Number(x.getAttribute('data-ed'))], t = w.prompt('Başlık:', a.title); if (!t || !t.trim()) return; var c = w.prompt('İçerik:', a.content); if (!c || !c.trim()) return; busy(x, function () { return run('editAnnouncement', { announcementId: a.id, title: t.trim(), content: c.trim() }).then(paint); }); }; });
        });
      }
      return paint();
    });
  }

  var PANELS = {
    'Bilgi Bankası ve Belge Sohbeti': kbPanel, 'Paylaşımlarım': sharesPanel, 'Ortak Çalışma Alanı': wsPanel, 'Sesli Not ve Planlar': planPanel,
    'Dil Koçu ve Çalışma Takibi': studyPanel, 'Takip Kuralları': followPanel, 'E-posta Asistanı': mailPanel, 'Sunum Üretici': deckPanel,
    'Hızlı Sor ve Eklenti': function (l) { quickPanel(l); }, 'Davet ve Bonus Kredi': invitePanel,
    'Yönetici Özeti': digestPanel, 'Destek Gelen Kutusu': supportPanel, 'Kötüye Kullanım Tarayıcısı': abusePanel, 'Sürüm Notu Yazıcısı': releasePanel, 'Kullanıcı Yönetimi': userMgmtPanel, 'Anket Yönetimi': pollPanel, 'Duyuru Yönetimi': annPanel
  };

  function register(n) {
    H = w.__aethrionSuiteUI && w.__aethrionSuiteUI.h; var P = w.__aethrionPanels;
    if (H && P && P.builtin) {
      Object.keys(PANELS).forEach(function (k) { P.builtin[k] = function (label) { PANELS[k](label || k); return true; }; });
      w.__aethrionExtrasUI = { panels: Object.keys(PANELS) };
      deepLinks();
    } else if (n < 60) w.setTimeout(function () { register(n + 1); }, 250);
  }
  /* ?ref=KOD → giriş yapılınca otomatik kullan; ?ask=metin&mode=summarize → Hızlı Sor'u aç */
  function deepLinks() {
    try {
      var q = new URLSearchParams(w.location.search), ref = q.get('ref');
      if (ref && /^[A-Za-z0-9]{6,10}$/.test(ref)) w.localStorage.setItem('aeRef', ref.toUpperCase());
      var ask = q.get('ask');
      if (ask) { w.__aethrionQuickPreset = { text: ask.slice(0, 12000), mode: /^(ask|summarize|translate|explain|improve)$/.test(q.get('mode') || '') ? q.get('mode') : 'ask', auto: false }; openWhenReady('Hızlı Sor ve Eklenti', 0); try { w.history.replaceState(null, '', w.location.pathname); } catch (e) { /* adres çubuğu temizlenemezse sorun değil */ } }
    } catch (e) { /* depolama kapalıysa davet ve derin bağlantı atlanır */ }
    (function tryRedeem(n) {
      var code = null; try { code = w.localStorage.getItem('aeRef'); } catch (e) { /* yok */ }
      if (!code) return;
      var u = H.user();
      if (!u) { if (n < 40) w.setTimeout(function () { tryRedeem(n + 1); }, 3000); return; }
      run('aethrionInviteRedeem', { code: code }).then(function () { toast('Davet bonusu hesabına eklendi 🎁', 'success'); }, function () { /* süresi geçmiş/kullanılmış: sessiz */ }).then(function () { try { w.localStorage.removeItem('aeRef'); } catch (e) { /* yok */ } });
    })(0);
  }
  function openWhenReady(name, n) {
    if (w.__aethrionPanels && w.__aethrionPanels.openFeature && H.user()) { w.__aethrionPanels.openFeature(name); return; }
    if (n < 40) w.setTimeout(function () { openWhenReady(name, n + 1); }, 1500);
  }
  register(0);
})(window, document);
