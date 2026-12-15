/* AETHRION Suite panelleri — hafıza, şablonlar, görevler/izleme, bildirim+onay+denetim, mini uygulama, toplantı notları,
   MCP, plan/ödeme, yönetim politikası, uygulamayı yükle. Sunucu: back4app/aethrion-suite.js.
   Herkese açık paneller üye/ziyaretçi fark etmeksizin açılır; limitler sunucuda paket bazlı uygulanır. */
(function (w, d) {
  'use strict';
  var P = null, CSS_ID = 'aesCss';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function msg(e) { return String((e && (e.message || e.error)) || e || 'Bilinmeyen hata').replace(/^Error:\s*/, ''); }
  function run(fn, p) { return w.Parse.Cloud.run(fn, p || {}); }
  function user() { try { return w.Parse && w.Parse.User && w.Parse.User.current(); } catch (e) { return null; } }
  function css() {
    if (d.getElementById(CSS_ID)) return; var s = d.createElement('style'); s.id = CSS_ID;
    s.textContent = [
      '.aes{display:grid;gap:16px;color:#b8d9d2}.aes h3{margin:0 0 6px;color:#effbf8;font-size:17px}.aes p{margin:0;color:#94b8b1;line-height:1.5}',
      '.aes-card{background:#041e19;border:1px solid #13342e;border-radius:16px;padding:16px 18px;display:grid;gap:12px}',
      '.aes input,.aes textarea,.aes select{width:100%;box-sizing:border-box;background:#001411;color:#e2f5f1;border:1px solid #084941;border-radius:12px;padding:11px 12px;font:15px Inter,system-ui,sans-serif}.aes textarea{min-height:90px;resize:vertical}',
      '.aes input:focus,.aes textarea:focus,.aes select:focus,.aes-btn:focus-visible{outline:2px solid #00ae99;outline-offset:1px}',
      '.aes-btn{border:1px solid #084941;background:#082621;color:#e2f5f1;border-radius:11px;padding:9px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aes-btn:hover{border-color:#00ae99}.aes-btn.pri{background:#007f6e;border-color:#00ae99}.aes-btn.bad{border-color:#7b2d2f;color:#fa9f9c}.aes-btn:disabled{opacity:.5;cursor:not-allowed}',
      '.aes-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.aes-row>.grow{flex:1 1 200px;min-width:0}',
      '.aes-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}',
      '.aes-item{background:#021914;border:1px solid #13342e;border-radius:12px;padding:12px;display:grid;gap:6px;align-content:start}.aes-item.on{border-color:#00ae99;background:#082520}',
      '.aes-note{font-size:12px;color:#719a91}.aes-ok{color:#49d4ab}.aes-bad{color:#f98180}.aes-warn{color:#f0b955}',
      '.aes-tabs{display:flex;gap:6px;flex-wrap:wrap}.aes-tab{border:1px solid #084941;background:#021914;color:#b8d9d2;border-radius:999px;padding:7px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aes-tab.on{background:#007f6e;color:#fff;border-color:#00ae99}',
      '.aes-meter{height:8px;border-radius:99px;background:#0c2b25;overflow:hidden}.aes-meter i{display:block;height:100%;background:linear-gradient(90deg,#00ae99,#49d4ab)}',
      '.aes-sw{display:flex;gap:10px;align-items:flex-start;cursor:pointer}.aes-sw input{width:auto;margin-top:3px}',
      '.aes-frame{width:100%;height:420px;border:1px solid #084941;border-radius:12px;background:#fff}',
      '.aes-tbl{width:100%;border-collapse:collapse;font-size:13px}.aes-tbl th,.aes-tbl td{border-bottom:1px solid #13342e;padding:6px 8px;text-align:left}.aes-tbl input{padding:6px 8px;font-size:13px;min-width:70px}',
      '.aes-out{white-space:pre-wrap;background:#001411;border:1px solid #13342e;border-radius:12px;padding:12px;max-height:340px;overflow:auto;font-size:14px}',
      '@media (max-width:560px){.aes-card{padding:14px}.aes-frame{height:320px}}'
    ].join('\n'); d.head.appendChild(s);
  }
  function frame(label, sub) {
    css(); var st = P.stage(); P.setHead(st, label, sub, ''); var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on'); return body;
  }
  function needLogin(body) { body.innerHTML = '<div class="aes"><div class="aes-card"><h3>Giriş gerekli</h3><p>Bu özellik hesabına özel çalışır. Giriş yaptıktan sonra tekrar aç.</p></div></div>'; }
  function toast(t, k) { try { P.note(t, k || 'info'); } catch (e) { /* bildirim yoksa sessiz */ } }
  function ago(iso) { if (!iso) return '—'; var t = new Date(iso); return isNaN(t) ? '—' : t.toLocaleString('tr-TR'); }
  function guard(body, label, sub, fn) {
    var b = frame(label, sub); if (!user()) { needLogin(b); return; }
    b.innerHTML = '<div class="aes"><div class="aes-card"><h3>Yükleniyor…</h3></div></div>';
    Promise.resolve().then(function () { return fn(b); }).catch(function (e) { b.innerHTML = '<div class="aes"><div class="aes-card"><h3>Açılamadı</h3><p class="aes-bad">' + esc(msg(e)) + '</p><p class="aes-note">Sunucu güncel değilse back4app klasörünü (main.js + aethrion-suite.js) yeniden dağıtın.</p></div></div>'; });
  }
  function bar(used, max) { var pct = max > 0 ? Math.min(100, Math.round(used / max * 100)) : 0; return '<div class="aes-meter" role="progressbar" aria-valuenow="' + used + '" aria-valuemax="' + max + '"><i style="width:' + pct + '%"></i></div>'; }
  function wrap(h) { return '<div class="aes">' + h + '</div>'; }
  function on(root, sel, ev, fn) { var el = root.querySelector(sel); if (el) el.addEventListener(ev, fn); }
  function busy(btn, f) { btn.disabled = true; return Promise.resolve().then(f).catch(function (e) { toast(msg(e), 'error'); }).then(function () { btn.disabled = false; }); }

  /* ---------------- Hafıza ve Kişiselleştirme ---------------- */
  function memoryPanel(label) {
    guard(null, label, 'Sohbet hafızası, özel mod, akıllı model yönlendirme', function (b) {
      return run('aethrionMemoryList').then(function (r) {
        function paint(r) {
          var pf = r.prefs;
          b.innerHTML = wrap(
            '<div class="aes-card"><h3>Ayarlar</h3>' +
            '<label class="aes-sw"><input type="checkbox" id="aesMemOn"' + (pf.memoryOn ? ' checked' : '') + '><span><b>Hafıza açık</b><br><span class="aes-note">Kayıtlı notların tüm AETHRION AI sohbetlerinde (Asistan, JARVIS, Ajan) bağlam olarak kullanılır. Sohbette “hatırla: …” yazarak da ekleyebilirsin.</span></span></label>' +
            '<label class="aes-sw"><input type="checkbox" id="aesPriv"' + (pf.privacy ? ' checked' : '') + '><span><b>Özel mod (yalnızca yerel model)</b><br><span class="aes-note">Sohbetlerin sadece senin Ollama modeline gider; web araması ve bulut sağlayıcıları kullanılmaz. Yerel model kapalıysa yanıt gelmez, veri dışarı çıkmaz.</span></span></label>' +
            '<label class="aes-sw"><input type="checkbox" id="aesSmart"' + (pf.smartRoute ? ' checked' : '') + '><span><b>Akıllı model yönlendirme</b><br><span class="aes-note">Kolay sorularda hızlı/ucuz yerel model, zor ve kod sorularında güçlü model seçilir.</span></span></label></div>' +
            '<div class="aes-card"><h3>Notlarım <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' +
            '<div class="aes-row"><input class="grow" id="aesMemText" maxlength="400" placeholder="Örn: Adım Ali, kısa ve maddeli cevap isterim" aria-label="Yeni not"><button class="aes-btn pri" id="aesMemAdd">Ekle</button></div>' +
            '<p class="aes-note">Parola, kart numarası ve gizli anahtarlar kaydedilmez.</p>' +
            (r.items.length ? '<div class="aes-grid">' + r.items.map(function (m) { return '<div class="aes-item' + (m.enabled ? ' on' : '') + '"><div>' + esc(m.text) + '</div><div class="aes-row"><label class="aes-note"><input type="checkbox" data-t="' + esc(m.id) + '"' + (m.enabled ? ' checked' : '') + ' style="width:auto"> kullan</label><button class="aes-btn bad" data-d="' + esc(m.id) + '">Sil</button></div></div>'; }).join('') + '</div><div><button class="aes-btn bad" id="aesMemClear">Tüm notları sil</button></div>' : '<p>Henüz not yok.</p>') + '</div>');
          function setPref(k, id) { on(b, id, 'change', function (e) { var p = {}; p[k] = e.target.checked; run('aethrionPrefsSet', p).then(function () { toast('Kaydedildi', 'success'); }).catch(function (er) { toast(msg(er), 'error'); e.target.checked = !e.target.checked; }); }); }
          setPref('memoryOn', '#aesMemOn'); setPref('privacy', '#aesPriv'); setPref('smartRoute', '#aesSmart');
          on(b, '#aesMemAdd', 'click', function (e) { var t = b.querySelector('#aesMemText').value; busy(e.currentTarget, function () { return run('aethrionMemorySave', { text: t }).then(function () { return run('aethrionMemoryList'); }).then(paint); }); });
          Array.prototype.forEach.call(b.querySelectorAll('[data-d]'), function (x) { x.onclick = function () { busy(x, function () { return run('aethrionMemoryDelete', { id: x.getAttribute('data-d') }).then(function () { return run('aethrionMemoryList'); }).then(paint); }); }; });
          Array.prototype.forEach.call(b.querySelectorAll('[data-t]'), function (x) { x.onchange = function () { var it = r.items.filter(function (m) { return m.id === x.getAttribute('data-t'); })[0]; run('aethrionMemorySave', { id: it.id, text: it.text, enabled: x.checked }).then(function () { return run('aethrionMemoryList'); }).then(paint).catch(function (er) { toast(msg(er), 'error'); }); }; });
          on(b, '#aesMemClear', 'click', function (e) { if (!w.confirm('Tüm hafıza notların silinsin mi?')) return; busy(e.currentTarget, function () { return run('aethrionMemoryDelete', { all: true }).then(function () { return run('aethrionMemoryList'); }).then(paint); }); });
        }
        paint(r);
      });
    });
  }
  function privacyPanel(label) { memoryPanel(label); }

  /* ---------------- Ajan Şablonları ---------------- */
  function templatePanel(label) {
    guard(null, label, 'Hazır uzman kişilikleri ve kendi şablonların; sohbetlerde etkin olur', function (b) {
      function load() { return run('aethrionTemplateList').then(paint); }
      function card(t, active, custom) { return '<div class="aes-item' + (active ? ' on' : '') + '"><div style="font-size:22px">' + esc(t.icon || '🧩') + '</div><b>' + esc(t.name) + '</b><span class="aes-note">' + esc(t.description || '') + '</span>' + ((t.skills || []).length ? '<span class="aes-note">Yetenek: ' + t.skills.map(esc).join(', ') + '</span>' : '') + '<div class="aes-row"><button class="aes-btn' + (active ? '' : ' pri') + '" data-use="' + esc(active ? '' : t.id) + '">' + (active ? 'Etkin — kapat' : 'Etkinleştir') + '</button>' + (custom ? '<button class="aes-btn" data-edit="' + esc(t.id) + '">Düzenle</button><button class="aes-btn bad" data-del="' + esc(t.id) + '">Sil</button>' : '') + '</div></div>'; }
      function paint(r) {
        b.innerHTML = wrap('<div class="aes-card"><h3>Hazır şablonlar</h3><div class="aes-grid">' + r.builtin.map(function (t) { return card(t, r.activeId === t.id, false); }).join('') + '</div></div>' +
          '<div class="aes-card"><h3>Benim şablonlarım <small class="aes-note">(' + r.custom.length + '/' + r.limit + ')</small></h3>' + (r.custom.length ? '<div class="aes-grid">' + r.custom.map(function (t) { return card(t, r.activeId === t.id, true); }).join('') + '</div>' : '<p>Henüz kendi şablonun yok.</p>') +
          (r.canCreate ? '<div id="aesTplForm" class="aes-card" style="background:#021914"><h3 id="aesTplHead">Yeni şablon</h3><div class="aes-row"><input style="max-width:70px" id="aesTplIcon" maxlength="4" value="🧩" aria-label="Simge"><input class="grow" id="aesTplName" maxlength="60" placeholder="Ad (örn: Satış Asistanı)" aria-label="Ad"></div><input id="aesTplDesc" maxlength="160" placeholder="Kısa açıklama" aria-label="Açıklama"><textarea id="aesTplPrompt" maxlength="1200" placeholder="Talimat: bu kişilik nasıl davranmalı, hangi tonda ve formatta yanıt vermeli?" aria-label="Talimat"></textarea><input id="aesTplSkills" placeholder="Yetenekler (virgülle ayır, en fazla 8)" aria-label="Yetenekler"><div class="aes-row"><button class="aes-btn pri" id="aesTplSave">Kaydet</button></div></div>' : '<p class="aes-warn">Şablon oluşturma izni yönetici tarafından “' + esc(r.creators) + '” ve üstü paketlere ayrıldı. Hazır şablonları yine kullanabilirsin.</p>') + '</div>');
        var editId = '';
        Array.prototype.forEach.call(b.querySelectorAll('[data-use]'), function (x) { x.onclick = function () { busy(x, function () { return run('aethrionPrefsSet', { personaId: x.getAttribute('data-use') }).then(load); }); }; });
        Array.prototype.forEach.call(b.querySelectorAll('[data-del]'), function (x) { x.onclick = function () { if (!w.confirm('Şablon silinsin mi?')) return; busy(x, function () { return run('aethrionTemplateDelete', { id: x.getAttribute('data-del') }).then(load); }); }; });
        Array.prototype.forEach.call(b.querySelectorAll('[data-edit]'), function (x) { x.onclick = function () { var t = r.custom.filter(function (c) { return c.id === x.getAttribute('data-edit'); })[0]; editId = t.id; b.querySelector('#aesTplIcon').value = t.icon; b.querySelector('#aesTplName').value = t.name; b.querySelector('#aesTplDesc').value = t.description; b.querySelector('#aesTplPrompt').value = t.prompt; b.querySelector('#aesTplSkills').value = (t.skills || []).join(', '); b.querySelector('#aesTplHead').textContent = 'Şablonu düzenle'; b.querySelector('#aesTplForm').scrollIntoView({ block: 'center' }); }; });
        on(b, '#aesTplSave', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionTemplateSave', { id: editId || undefined, icon: b.querySelector('#aesTplIcon').value, name: b.querySelector('#aesTplName').value, description: b.querySelector('#aesTplDesc').value, prompt: b.querySelector('#aesTplPrompt').value, skills: b.querySelector('#aesTplSkills').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean) }).then(function () { toast('Şablon kaydedildi', 'success'); return load(); }); }); });
      }
      return load();
    });
  }

  /* ---------------- Görevler ve Site İzleme ---------------- */
  var EVERY = [[60, 'Saatte bir'], [360, '6 saatte bir'], [720, '12 saatte bir'], [1440, 'Günde bir'], [10080, 'Haftada bir']];
  function tasksPanel(label) {
    guard(null, label, 'Zamanlanmış yapay zekâ görevleri ve site izleme; sonuçlar bildirim olarak gelir', function (b) {
      function load() { return run('aethrionTaskList').then(paint); }
      function paint(r) {
        var lim = r.limits;
        b.innerHTML = wrap('<div class="aes-card"><h3>Yeni görev</h3><div class="aes-tabs" role="tablist"><button class="aes-tab on" data-ty="ai">Yapay zekâ görevi</button><button class="aes-tab" data-ty="watch">Site izleme</button></div>' +
          '<input id="aesTkTitle" maxlength="80" placeholder="Başlık" aria-label="Başlık"><textarea id="aesTkPrompt" maxlength="1500" placeholder="Görev metni (örn: Her sabah bana 3 maddelik teknoloji özeti hazırla)" aria-label="Görev metni"></textarea><input id="aesTkUrl" type="url" placeholder="https://siteniz.com" aria-label="Adres" style="display:none">' +
          '<div class="aes-row"><select id="aesTkEvery" class="grow" aria-label="Sıklık"></select><button class="aes-btn pri" id="aesTkSave">Kaydet</button></div>' +
          '<p class="aes-note">Paket limitin: ' + lim.tasks + ' görev, ' + lim.watches + ' izleme · en sık: yapay zekâ ' + lim.taskMinMinutes + ' dk, izleme ' + lim.watchMinMinutes + ' dk. Görevler siteyi ziyaret etmesen de GitHub arka plan turuyla çalışır (en geç ~1 saat gecikmeyle). Telegram bildirimi için kurucu panelindeki bot kurulumuna bak.</p></div>' +
          '<div class="aes-card"><h3>Görevlerim</h3>' + (r.items.length ? '<div class="aes-grid">' + r.items.map(function (t) { return '<div class="aes-item"><b>' + (t.type === 'watch' ? '🌐 ' : '🤖 ') + esc(t.title) + '</b><span class="aes-note">' + (t.type === 'watch' ? esc(t.url) : esc(t.prompt).slice(0, 120)) + '</span><span class="aes-note">Sıklık: ' + t.everyMin + ' dk · Sonraki: ' + esc(ago(t.nextRun)) + '</span><span class="' + (t.lastStatus === 'ok' ? 'aes-ok' : (t.lastStatus ? 'aes-bad' : 'aes-note')) + '">' + (t.lastStatus ? esc(t.lastStatus.toUpperCase()) + ' · ' + esc(ago(t.lastRun)) : 'Henüz çalışmadı') + '</span>' + (t.lastResult ? '<details><summary class="aes-note">Son sonuç</summary><div class="aes-out">' + esc(t.lastResult) + '</div></details>' : '') + '<div class="aes-row"><button class="aes-btn" data-run="' + esc(t.id) + '">Şimdi çalıştır</button><button class="aes-btn" data-tog="' + esc(t.id) + '">' + (t.enabled ? 'Duraklat' : 'Sürdür') + '</button><button class="aes-btn bad" data-del="' + esc(t.id) + '">Sil</button></div></div>'; }).join('') + '</div>' : '<p>Henüz görev yok.</p>') + '</div>');
        var type = 'ai', sel = b.querySelector('#aesTkEvery');
        function fillEvery() { var min = type === 'watch' ? lim.watchMinMinutes : lim.taskMinMinutes; sel.innerHTML = EVERY.filter(function (e) { return e[0] >= min; }).map(function (e) { return '<option value="' + e[0] + '">' + e[1] + '</option>'; }).join(''); }
        fillEvery();
        Array.prototype.forEach.call(b.querySelectorAll('[data-ty]'), function (x) { x.onclick = function () { type = x.getAttribute('data-ty'); Array.prototype.forEach.call(b.querySelectorAll('[data-ty]'), function (y) { y.classList.toggle('on', y === x); }); b.querySelector('#aesTkPrompt').style.display = type === 'ai' ? '' : 'none'; b.querySelector('#aesTkUrl').style.display = type === 'watch' ? '' : 'none'; fillEvery(); }; });
        on(b, '#aesTkSave', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionTaskSave', { type: type, title: b.querySelector('#aesTkTitle').value, prompt: b.querySelector('#aesTkPrompt').value, url: b.querySelector('#aesTkUrl').value, everyMin: Number(sel.value) }).then(function () { toast('Görev kaydedildi', 'success'); return load(); }); }); });
        Array.prototype.forEach.call(b.querySelectorAll('[data-run]'), function (x) { x.onclick = function () { busy(x, function () { return run('aethrionTaskRunNow', { id: x.getAttribute('data-run') }).then(function (res) { toast('Sonuç: ' + res.status, res.status === 'ok' ? 'success' : 'warning'); return load(); }); }); }; });
        Array.prototype.forEach.call(b.querySelectorAll('[data-del]'), function (x) { x.onclick = function () { if (!w.confirm('Görev silinsin mi?')) return; busy(x, function () { return run('aethrionTaskDelete', { id: x.getAttribute('data-del') }).then(load); }); }; });
        Array.prototype.forEach.call(b.querySelectorAll('[data-tog]'), function (x) { x.onclick = function () { var t = r.items.filter(function (i) { return i.id === x.getAttribute('data-tog'); })[0]; busy(x, function () { return run('aethrionTaskSave', { id: t.id, type: t.type, title: t.title, prompt: t.prompt, url: t.url, everyMin: t.everyMin, enabled: !t.enabled }).then(load); }); }; });
      }
      return load();
    });
  }

  /* ---------------- Bildirimler, Onay Merkezi, Denetim Günlüğü ---------------- */
  function inboxPanel(label) {
    guard(null, label, 'Bildirimler, insan onayı bekleyen kararlar ve ortak denetim günlüğü', function (b) {
      var tab = 'notice';
      function load() {
        if (tab === 'notice') return run('aethrionNoticeList').then(function (r) { paint(r.items.map(function (n) { return '<div class="aes-item"><b class="' + (n.level === 'fail' ? 'aes-bad' : n.level === 'warn' ? 'aes-warn' : n.level === 'ok' ? 'aes-ok' : '') + '">' + (n.read ? '' : '● ') + esc(n.title) + '</b><span>' + esc(n.body) + '</span><span class="aes-note">' + esc(ago(n.createdAt)) + '</span></div>'; }).join('') || '<p>Bildirim yok.</p>', r.unread ? '<button class="aes-btn" id="aesMark">Tümünü okundu yap (' + r.unread + ')</button>' : ''); });
        if (tab === 'approval') return run('aethrionApprovalList', { status: 'pending' }).then(function (r) { paint('<div class="aes-grid">' + (r.items.map(function (a) { return '<div class="aes-item"><b>' + esc(a.title) + '</b><span class="' + (a.risk === 'high' ? 'aes-bad' : a.risk === 'med' ? 'aes-warn' : 'aes-note') + '">Risk: ' + esc(a.risk) + ' · Kaynak: ' + esc(a.source) + '</span><span>' + esc(a.detail) + '</span><span class="aes-note">' + esc(ago(a.createdAt)) + '</span><div class="aes-row"><button class="aes-btn pri" data-ap="' + esc(a.id) + '" data-dc="approved">Onayla</button><button class="aes-btn bad" data-ap="' + esc(a.id) + '" data-dc="rejected">Reddet</button></div></div>'; }).join('') || '<p>Bekleyen karar yok.</p>') + '</div>',
          '<div class="aes-row"><input class="grow" id="aesApTitle" maxlength="160" placeholder="Karar kaydı oluştur (örn: Haftalık raporu müşteriye gönder)" aria-label="Karar başlığı"><button class="aes-btn" id="aesApAdd">Kuyruğa ekle</button></div>'); });
        return run('aethrionActivityList').then(function (r) { paint('<table class="aes-tbl"><tr><th>Zaman</th><th>Kim</th><th>Eylem</th><th>Hedef</th><th>Ayrıntı</th></tr>' + (r.items.map(function (i) { return '<tr><td>' + esc(ago(i.at)) + '</td><td>' + esc(i.actor) + '</td><td>' + esc(i.action) + '</td><td>' + esc(i.target) + '</td><td>' + esc(i.detail) + '</td></tr>'; }).join('') || '<tr><td colspan="5">Kayıt yok.</td></tr>') + '</table>', ''); });
      }
      function paint(inner, head) {
        b.innerHTML = wrap('<div class="aes-card"><div class="aes-tabs"><button class="aes-tab' + (tab === 'notice' ? ' on' : '') + '" data-tab="notice">Bildirimler</button><button class="aes-tab' + (tab === 'approval' ? ' on' : '') + '" data-tab="approval">Onay kuyruğu</button><button class="aes-tab' + (tab === 'log' ? ' on' : '') + '" data-tab="log">Denetim günlüğü</button></div>' + (tab === 'approval' ? head : '') + '<div class="aes-grid" style="display:' + (tab === 'notice' ? 'grid' : 'block') + '">' + inner + '</div>' + (tab === 'notice' ? head : '') + '</div>');
        Array.prototype.forEach.call(b.querySelectorAll('[data-tab]'), function (x) { x.onclick = function () { tab = x.getAttribute('data-tab'); load().catch(function (e) { toast(msg(e), 'error'); }); }; });
        on(b, '#aesMark', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionNoticeMark').then(load); }); });
        on(b, '#aesApAdd', 'click', function (e) { var t = b.querySelector('#aesApTitle').value; busy(e.currentTarget, function () { return run('aethrionApprovalCreate', { title: t, source: 'manual' }).then(load); }); });
        Array.prototype.forEach.call(b.querySelectorAll('[data-ap]'), function (x) { x.onclick = function () { busy(x, function () { return run('aethrionApprovalDecide', { id: x.getAttribute('data-ap'), decision: x.getAttribute('data-dc') }).then(load); }); }; });
      }
      return load();
    });
  }

  /* ---------------- Mini Uygulama Üretici ---------------- */
  function miniAppPanel(label) {
    guard(null, label, 'Ne istediğini yaz; yapay zekâ tek dosyalık küçük bir uygulama üretir, güvenli kutuda çalıştırır', function (b) {
      var cur = { html: '', prompt: '', id: '' };
      function load() { return run('aethrionMiniAppList').then(paint); }
      function preview(html) { var f = b.querySelector('#aesFrame'); if (f) f.srcdoc = html || ''; }
      function paint(r) {
        b.innerHTML = wrap('<div class="aes-card"><h3>Uygulamanı anlat</h3><textarea id="aesMaPrompt" maxlength="1500" placeholder="Örn: Pomodoro sayacı: 25 dk çalışma, 5 dk mola, başlat/duraklat düğmeleri ve tamamlanan tur sayısı" aria-label="Uygulama tarifi">' + esc(cur.prompt) + '</textarea><div class="aes-row"><button class="aes-btn pri" id="aesMaGen">' + (cur.html ? 'Bu isteğe göre güncelle' : 'Uygulamayı üret') + '</button><button class="aes-btn" id="aesMaNew">Yeni başla</button></div><p class="aes-note">Her üretim 2 yapay zekâ kredisi harcar. Uygulama internete ve sayfana erişemeyen izole bir kutuda çalışır.</p></div>' +
          '<div class="aes-card"><h3>Önizleme</h3><iframe id="aesFrame" class="aes-frame" sandbox="allow-scripts" title="Mini uygulama önizleme" referrerpolicy="no-referrer"></iframe><div class="aes-row"><input class="grow" id="aesMaTitle" maxlength="80" placeholder="Kaydetmek için başlık" aria-label="Başlık"><button class="aes-btn" id="aesMaSave">Kaydet</button><button class="aes-btn" id="aesMaDl">HTML indir</button></div></div>' +
          '<div class="aes-card"><h3>Uygulamalarım <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' + (r.items.length ? '<div class="aes-grid">' + r.items.map(function (a) { return '<div class="aes-item"><b>' + esc(a.title) + '</b><span class="aes-note">' + esc(ago(a.updatedAt)) + '</span><div class="aes-row"><button class="aes-btn" data-open="' + esc(a.id) + '">Aç</button><button class="aes-btn bad" data-del="' + esc(a.id) + '">Sil</button></div></div>'; }).join('') + '</div>' : '<p>Henüz kayıtlı uygulama yok.</p>') + '</div>');
        preview(cur.html);
        on(b, '#aesMaNew', 'click', function () { cur = { html: '', prompt: '', id: '' }; paint(r); });
        on(b, '#aesMaGen', 'click', function (e) { var pr = b.querySelector('#aesMaPrompt').value; busy(e.currentTarget, function () { e.currentTarget.textContent = 'Üretiliyor… (30–60 sn)'; return run('aethrionMiniAppGenerate', { prompt: pr, previousHtml: cur.html || undefined }).then(function (g) { cur.html = g.html; cur.prompt = pr; toast('Uygulama hazır', 'success'); return load(); }); });});
        on(b, '#aesMaSave', 'click', function (e) { if (!cur.html) { toast('Önce bir uygulama üret.', 'warning'); return; } var t = b.querySelector('#aesMaTitle').value; busy(e.currentTarget, function () { return run('aethrionMiniAppSave', { id: cur.id || undefined, title: t, html: cur.html, prompt: cur.prompt }).then(function (s) { cur.id = s.id; toast('Kaydedildi', 'success'); return load(); }); }); });
        on(b, '#aesMaDl', 'click', function () { if (!cur.html) { toast('Önce bir uygulama üret.', 'warning'); return; } var a = d.createElement('a'); a.href = URL.createObjectURL(new Blob([cur.html], { type: 'text/html' })); a.download = 'mini-uygulama.html'; d.body.appendChild(a); a.click(); a.remove(); });
        Array.prototype.forEach.call(b.querySelectorAll('[data-open]'), function (x) { x.onclick = function () { var it = r.items.filter(function (i) { return i.id === x.getAttribute('data-open'); })[0]; cur = { html: it.html, prompt: it.prompt, id: it.id }; paint(r); b.querySelector('#aesMaTitle').value = it.title; }; });
        Array.prototype.forEach.call(b.querySelectorAll('[data-del]'), function (x) { x.onclick = function () { if (!w.confirm('Uygulama silinsin mi?')) return; busy(x, function () { return run('aethrionMiniAppDelete', { id: x.getAttribute('data-del') }).then(function () { if (cur.id === x.getAttribute('data-del')) cur = { html: '', prompt: '', id: '' }; return load(); }); }); }; });
      }
      return load();
    });
  }

  /* ---------------- Toplantı Notları ---------------- */
  function meetingPanel(label) {
    guard(null, label, 'Konuşmayı yaz veya tarayıcıyla dinlet; özet, karar ve eylem maddeleri çıkarılır', function (b) {
      var rec = null, listening = false, lastResult = null;
      var SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      function load() { return run('aethrionMeetingList').then(paint); }
      function paint(r) {
        b.innerHTML = wrap('<div class="aes-card"><h3>Yeni toplantı</h3><input id="aesMtTitle" maxlength="80" placeholder="Toplantı başlığı" aria-label="Başlık"><textarea id="aesMtText" style="min-height:160px" maxlength="30000" placeholder="Toplantı metnini buraya yapıştır veya mikrofonla dikte et" aria-label="Metin"></textarea>' +
          '<div class="aes-row">' + (SR ? '<button class="aes-btn" id="aesMtMic">🎙️ Dinlemeyi başlat</button>' : '<span class="aes-note">Bu tarayıcı konuşma tanımayı desteklemiyor; metni yapıştır.</span>') + '<button class="aes-btn pri" id="aesMtGo">Özetle</button></div><p class="aes-note">Ses yalnızca tarayıcının konuşma tanıma servisine gider; AETHRION sese erişmez. Her özet 2 yapay zekâ kredisi harcar.</p><div id="aesMtOut"></div></div>' +
          '<div class="aes-card"><h3>Kayıtlı toplantılar <small class="aes-note">(' + r.items.length + '/' + r.limit + ')</small></h3>' + (r.items.length ? '<div class="aes-grid">' + r.items.map(function (m) { return '<div class="aes-item"><b>' + esc(m.title) + '</b><span class="aes-note">' + esc(ago(m.createdAt)) + '</span><div class="aes-out">' + esc(m.result ? fmt(m.result) : m.transcript.slice(0, 300)) + '</div><button class="aes-btn bad" data-del="' + esc(m.id) + '">Sil</button></div>'; }).join('') + '</div>' : '<p>Henüz kayıt yok.</p>') + '</div>');
        function fmt(x) { return 'ÖZET: ' + x.summary + (x.decisions.length ? '\n\nKARARLAR:\n• ' + x.decisions.join('\n• ') : '') + (x.actions.length ? '\n\nEYLEMLER:\n• ' + x.actions.map(function (a) { return (a.owner ? a.owner + ': ' : '') + a.task + (a.due ? ' (' + a.due + ')' : ''); }).join('\n• ') : '') + (x.questions.length ? '\n\nAÇIK SORULAR:\n• ' + x.questions.join('\n• ') : ''); }
        var ta = b.querySelector('#aesMtText'), mic = b.querySelector('#aesMtMic');
        if (mic && SR) mic.onclick = function () {
          if (listening) { try { rec.stop(); } catch (e) { /* zaten durdu */ } return; }
          rec = new SR(); rec.lang = 'tr-TR'; rec.continuous = true; rec.interimResults = false;
          rec.onresult = function (ev) { for (var i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) ta.value += (ta.value && !/\s$/.test(ta.value) ? ' ' : '') + ev.results[i][0].transcript; };
          rec.onerror = function (ev) { toast('Mikrofon: ' + (ev.error === 'not-allowed' ? 'izin verilmedi' : ev.error), 'error'); };
          rec.onend = function () { listening = false; mic.textContent = '🎙️ Dinlemeyi başlat'; };
          try { rec.start(); listening = true; mic.textContent = '⏹️ Durdur'; } catch (e) { toast(msg(e), 'error'); }
        };
        on(b, '#aesMtGo', 'click', function (e) { var out = b.querySelector('#aesMtOut'), title = b.querySelector('#aesMtTitle').value, text = ta.value; busy(e.currentTarget, function () { out.innerHTML = '<p>Özetleniyor…</p>'; return run('aethrionMeetingSummarize', { title: title, transcript: text }).then(function (s) { lastResult = s; out.innerHTML = '<div class="aes-out">' + esc(fmt(s.result)) + '</div><div class="aes-row"><button class="aes-btn pri" id="aesMtSave">Kaydet</button><button class="aes-btn" id="aesMtCopy">Kopyala</button></div>'; on(out, '#aesMtSave', 'click', function (ev) { busy(ev.currentTarget, function () { return run('aethrionMeetingSave', { title: s.title, transcript: text, result: s.result }).then(function () { toast('Kaydedildi', 'success'); return load(); }); }); }); on(out, '#aesMtCopy', 'click', function () { try { w.navigator.clipboard.writeText(fmt(s.result)); toast('Kopyalandı', 'success'); } catch (er) { toast('Kopyalanamadı', 'error'); } }); }).catch(function (er) { out.innerHTML = '<p class="aes-bad">' + esc(msg(er)) + '</p>'; }); }); });
        Array.prototype.forEach.call(b.querySelectorAll('[data-del]'), function (x) { x.onclick = function () { if (!w.confirm('Toplantı notu silinsin mi?')) return; busy(x, function () { return run('aethrionMeetingDelete', { id: x.getAttribute('data-del') }).then(load); }); }; });
      }
      return load();
    });
  }

  /* ---------------- MCP Sunucuları ---------------- */
  function mcpPanel(label) {
    guard(null, label, 'Kendi MCP sunucunu bağla; araçlarını listele ve her çağrıyı onaylayarak çalıştır', function (b) {
      var saved = {}; try { saved = JSON.parse(w.sessionStorage.getItem('aeMcp') || '{}') || {}; } catch (e) { saved = {}; }
      var tools = [];
      b.innerHTML = wrap('<div class="aes-card"><h3>Sunucu</h3><input id="aesMcUrl" type="url" placeholder="https://mcp.ornek.com/mcp" value="' + esc(saved.url || '') + '" aria-label="MCP adresi"><input id="aesMcTok" type="password" autocomplete="off" placeholder="Erişim belirteci (isteğe bağlı)" value="' + esc(saved.token || '') + '" aria-label="Belirteç"><div class="aes-row"><button class="aes-btn pri" id="aesMcList">Araçları listele</button></div><p class="aes-note">Yalnızca herkese açık https MCP sunucuları (akışlı HTTP) desteklenir. Belirteç yalnızca bu sekmede tutulur, sunucuya kaydedilmez ve günlüğe yazılmaz. Günlük MCP çağrı hakkın pakete göre sınırlıdır; her araç çağrısı senin onayını ister.</p></div><div id="aesMcOut"></div>');
      function creds() { var c = { url: b.querySelector('#aesMcUrl').value.trim(), token: b.querySelector('#aesMcTok').value }; try { w.sessionStorage.setItem('aeMcp', JSON.stringify(c)); } catch (e) { /* depolama kapalı olabilir */ } return c; }
      on(b, '#aesMcList', 'click', function (e) { var c = creds(), out = b.querySelector('#aesMcOut'); busy(e.currentTarget, function () { out.innerHTML = '<div class="aes-card"><p>Bağlanılıyor…</p></div>'; return run('aethrionMcpProxy', { op: 'tools', url: c.url, token: c.token }).then(function (r) {
        tools = r.tools; out.innerHTML = '<div class="aes-card"><h3>Araçlar (' + tools.length + ')</h3>' + (tools.map(function (t, i) { return '<div class="aes-item"><b>' + esc(t.name) + '</b><span class="aes-note">' + esc(t.description) + '</span>' + (t.schema ? '<details><summary class="aes-note">Şema</summary><div class="aes-out">' + esc(JSON.stringify(t.schema, null, 2)) + '</div></details>' : '') + '<textarea data-args="' + i + '" placeholder=\'Argümanlar (JSON), örn: {"q":"merhaba"}\' aria-label="Argümanlar">{}</textarea><div class="aes-row"><button class="aes-btn pri" data-call="' + i + '">Çağır (onaylı)</button></div><div class="aes-out" data-res="' + i + '" style="display:none"></div></div>'; }).join('') || '<p>Sunucu araç döndürmedi.</p>') + '</div>';
        Array.prototype.forEach.call(out.querySelectorAll('[data-call]'), function (x) { x.onclick = function () { var i = Number(x.getAttribute('data-call')), t = tools[i], raw = out.querySelector('[data-args="' + i + '"]').value, args; try { args = JSON.parse(raw || '{}'); } catch (er) { toast('Argümanlar geçerli JSON değil.', 'error'); return; } if (!w.confirm('“' + t.name + '” aracı ' + c.url + ' sunucusunda şu argümanlarla çalıştırılacak:\n\n' + JSON.stringify(args).slice(0, 400) + '\n\nOnaylıyor musun?')) return; var res = out.querySelector('[data-res="' + i + '"]'); busy(x, function () { return run('aethrionMcpProxy', { op: 'call', url: c.url, token: c.token, name: t.name, arguments: args, confirmed: true }).then(function (rr) { res.style.display = 'block'; res.textContent = (rr.isError ? 'HATA: ' : '') + rr.text; }); }); }; });
      }).catch(function (er) { out.innerHTML = '<div class="aes-card"><p class="aes-bad">' + esc(msg(er)) + '</p></div>'; }); }); });
    });
  }

  /* ---------------- Plan ve Ödeme ---------------- */
  function billingPanel(label) {
    guard(null, label, 'Paketin, günlük kullanımın ve yükseltme seçenekleri', function (b) {
      return Promise.all([run('aethrionSuiteMe'), run('aethrionBillingStatus')]).then(function (res) {
        var me = res[0], bs = res[1], L = me.limits, U = me.used;
        function row(k, name) { return '<tr><td>' + name + '</td>' + ['member', 'pro', 'team'].map(function (t) { var v = t === 'member' ? bs.free[k] : (bs.plans.filter(function (p) { return p.id === t; })[0] || { limits: {} }).limits[k]; return '<td>' + (v == null ? '—' : v) + '</td>'; }).join('') + '</tr>'; }
        b.innerHTML = wrap('<div class="aes-card"><h3>Paketin: ' + esc(me.tierLabel) + '</h3><div><span class="aes-note">Bugünkü yapay zekâ kredisi: ' + U.ai + ' / ' + L.aiCredits + '</span>' + bar(U.ai, L.aiCredits) + '</div>' + (L.mcpCalls ? '<div><span class="aes-note">Bugünkü MCP çağrısı: ' + U.mcp + ' / ' + L.mcpCalls + '</span>' + bar(U.mcp, L.mcpCalls) + '</div>' : '') + (me.staff ? '<p class="aes-ok">Yönetici hesapları tüm özelliklere ödeme yapmadan sahiptir.</p>' : '') + '</div>' +
          '<div class="aes-card"><h3>Paket karşılaştırma</h3><table class="aes-tbl"><tr><th>Limit</th><th>Üye</th><th>Pro</th><th>Takım</th></tr>' + row('memory', 'Hafıza notu') + row('templates', 'Şablon') + row('tasks', 'Zamanlı görev') + row('watches', 'Site izleme') + row('miniapps', 'Mini uygulama') + row('meetings', 'Toplantı notu') + row('mcpServers', 'MCP sunucusu') + row('mcpCalls', 'Günlük MCP çağrısı') + row('aiCredits', 'Günlük AI kredisi') + '</table></div>' +
          '<div class="aes-card"><h3>Yükselt</h3>' + (bs.configured ? '<div class="aes-row">' + bs.plans.map(function (p) { return '<button class="aes-btn pri" data-buy="' + esc(p.id) + '"' + (p.available && !me.staff ? '' : ' disabled') + '>' + esc(p.label) + (p.available ? '' : ' (yakında)') + '</button>'; }).join('') + (bs.subscription ? '<button class="aes-btn" id="aesPortal">Aboneliği yönet</button>' : '') + '</div><p class="aes-note">Ödeme Stripe üzerinden alınır; kart bilgin AETHRION’a ulaşmaz. İptal sonrası paket otomatik Üye’ye döner.</p>' : '<p class="aes-warn">Online ödeme henüz etkinleştirilmedi. Etkinleşince bu bölümden Pro ve Takım paketine geçebileceksin.</p>') + '</div>');
        Array.prototype.forEach.call(b.querySelectorAll('[data-buy]'), function (x) { x.onclick = function () { busy(x, function () { return run('aethrionCheckoutCreate', { plan: x.getAttribute('data-buy'), origin: w.location.origin }).then(function (r) { w.location.href = r.url; }); }); }; });
        on(b, '#aesPortal', 'click', function (e) { busy(e.currentTarget, function () { return run('aethrionBillingPortal', { origin: w.location.origin }).then(function (r) { w.location.href = r.url; }); }); });
      });
    });
  }
  function checkoutReturn() {
    try {
      var q = new URLSearchParams(w.location.search), id = q.get('aeCheckout'); if (!id) return;
      var clean = function () { try { q.delete('aeCheckout'); var s = q.toString(); w.history.replaceState(null, '', w.location.pathname + (s ? '?' + s : '') + w.location.hash); } catch (e) { /* adres çubuğu değişmese de sorun yok */ } };
      if (id === 'cancel') { clean(); toast('Ödeme iptal edildi.', 'info'); return; }
      (function wait(n) { if (!user()) { if (n < 40) w.setTimeout(function () { wait(n + 1); }, 500); return; }
        run('aethrionCheckoutConfirm', { sessionId: id }).then(function (r) { clean(); toast('Paketin etkinleşti: ' + r.plan, 'success'); try { w.Parse.User.current().fetch(); } catch (e) { /* oturum yenilenir */ } }).catch(function (e) { toast(msg(e), 'error'); clean(); }); })(0);
    } catch (e) { /* URL işlenemedi */ }
  }

  /* ---------------- Yönetim Politikası (admin/kurucu) ---------------- */
  var KEY_TR = { memory: 'Hafıza notu', templates: 'Şablon', tasks: 'Görev', watches: 'İzleme', miniapps: 'Mini uygulama', meetings: 'Toplantı', mcpServers: 'MCP sunucusu', mcpCalls: 'MCP çağrı/gün', aiCredits: 'AI kredi/gün', taskMinMinutes: 'Görev min dk', watchMinMinutes: 'İzleme min dk' };
  function policyPanel(label) {
    guard(null, label, 'Paket limitleri, şablon oluşturma izni ve kullanım istatistiği', function (b) {
      return Promise.all([run('aethrionAdminPolicyGet'), run('aethrionAdminSuiteStats')]).then(function (res) {
        var p = res[0], s = res[1], tiers = p.tiers.filter(function (t) { return t !== 'guest' && t !== 'founder'; });
        b.innerHTML = wrap('<div class="aes-card"><h3>Kullanım</h3><p>' + Object.keys(s.counts).map(function (k) { return esc(k.replace('Aethrion', '')) + ': <b>' + (s.counts[k] == null ? '?' : s.counts[k]) + '</b>'; }).join(' · ') + '</p>' + (s.topToday.length ? '<p class="aes-note">Bugün en çok kredi kullanan: ' + s.topToday.map(function (t) { return esc(t.user) + ' (' + t.ai + ')'; }).join(', ') + '</p>' : '') + '</div>' +
          '<div class="aes-card"><h3>Kim şablon/ajan oluşturabilir?</h3><select id="aesCreators" aria-label="Oluşturma izni">' + [['member', 'Tüm üyeler'], ['pro', 'Pro ve üstü'], ['team', 'Takım ve üstü'], ['staff', 'Yalnızca kurucu/admin']].map(function (o) { return '<option value="' + o[0] + '"' + (p.templateCreators === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
          '<div class="aes-card"><h3>Paket limitleri</h3><p class="aes-note">Boş bırakılan hücre varsayılanı kullanır (gri değer). Kurucu hesabı her zaman sınırsızdır.</p><div style="overflow:auto"><table class="aes-tbl"><tr><th>Limit</th>' + tiers.map(function (t) { return '<th>' + esc(p.labels[t]) + '</th>'; }).join('') + '</tr>' + p.keys.map(function (k) { return '<tr><td>' + esc(KEY_TR[k] || k) + '</td>' + tiers.map(function (t) { var ov = (p.overrides[t] || {})[k]; return '<td><input type="number" min="0" max="100000" data-t="' + t + '" data-k="' + k + '" value="' + (ov == null ? '' : ov) + '" placeholder="' + p.defaults[t][k] + '" aria-label="' + esc(p.labels[t] + ' ' + (KEY_TR[k] || k)) + '"></td>'; }).join('') + '</tr>'; }).join('') + '</table></div><div class="aes-row"><button class="aes-btn pri" id="aesPolSave">Kaydet</button></div></div>');
        on(b, '#aesPolSave', 'click', function (e) { var ov = {}; Array.prototype.forEach.call(b.querySelectorAll('input[data-t]'), function (i) { if (i.value === '') return; var t = i.getAttribute('data-t'); (ov[t] = ov[t] || {})[i.getAttribute('data-k')] = Number(i.value); }); busy(e.currentTarget, function () { return run('aethrionAdminPolicySet', { overrides: ov, templateCreators: b.querySelector('#aesCreators').value }).then(function () { toast('Politika kaydedildi', 'success'); }); }); });
      });
    });
  }

  /* ---------------- Uygulamayı Yükle (PWA) ---------------- */
  function pwaPanel(label) {
    var b = frame(label, 'AETHRION’u telefona veya bilgisayara uygulama gibi yükle; çevrimdışı açılış sayfası dahil');
    var standalone = (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) || w.navigator.standalone;
    var ios = /iphone|ipad|ipod/i.test(w.navigator.userAgent), can = !!w.__aePwaPrompt, sw = 'serviceWorker' in w.navigator;
    b.innerHTML = wrap('<div class="aes-card"><h3>' + (standalone ? '✅ Uygulama olarak açık' : 'Uygulamayı yükle') + '</h3>' +
      (standalone ? '<p>AETHRION şu an yüklü uygulama olarak çalışıyor.</p>' : (can ? '<button class="aes-btn pri" id="aesInstall">Şimdi yükle</button>' : ios ? '<p>iPhone/iPad: Safari’de <b>Paylaş</b> düğmesine dokun, ardından <b>Ana Ekrana Ekle</b>’yi seç.</p>' : '<p>Tarayıcı menüsünden “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini kullan. Seçenek görünmüyorsa siteyi birkaç kez ziyaret edip yeniden dene.</p>')) +
      '<p class="aes-note">Çevrimdışı destek: ' + (sw ? 'etkin (ağ yokken çevrimdışı sayfa açılır; giriş ve yapay zekâ için internet gerekir)' : 'bu tarayıcıda desteklenmiyor') + '.</p></div>');
    on(b, '#aesInstall', 'click', function () { var e = w.__aePwaPrompt; if (!e) return; e.prompt(); e.userChoice.then(function (c) { toast(c && c.outcome === 'accepted' ? 'Yükleniyor…' : 'İptal edildi', 'info'); w.__aePwaPrompt = null; }); });
  }

  var PANELS = {
    'Hafıza ve Kişiselleştirme': memoryPanel, 'Gizlilik Modu': privacyPanel, 'Ajan Şablonları': templatePanel, 'Görevler ve Site İzleme': tasksPanel,
    'Bildirim ve Onay Merkezi': inboxPanel, 'Mini Uygulama Üretici': miniAppPanel, 'Toplantı Notları': meetingPanel, 'MCP Sunucuları': mcpPanel,
    'Plan ve Ödeme': billingPanel, 'Yönetim Politikası': policyPanel, 'Uygulamayı Yükle': pwaPanel
  };
  (function reg(n) {
    P = w.__aethrionPanels;
    if (P && P.builtin) { Object.keys(PANELS).forEach(function (k) { P.builtin[k] = function (label) { PANELS[k](label || k); return true; }; }); }
    else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250);
  })(0);
  checkoutReturn();
  w.__aethrionSuiteUI = { panels: Object.keys(PANELS), h: { frame: frame, guard: guard, esc: esc, msg: msg, run: run, wrap: wrap, on: on, busy: busy, toast: toast, bar: bar, ago: ago, needLogin: needLogin, user: user, css: css, setP: function (x) { P = x; } } };
})(window, document);
