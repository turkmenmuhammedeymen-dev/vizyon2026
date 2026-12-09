/* AETHRION Klasik Sistem: eski çalışan sistemin (Projelerim, Arşiv, Çöp Kutusu, Talepler ve tüm eski araçlar) tek panelde toplandığı yer.
   Eski aethrion-legacy.js fonksiyonlarını (loadProjects/loadArchive/loadTrash...) olduğu gibi kullanır; yeni kod veri mantığına dokunmaz. */
(function (w) {
  'use strict';
  var d = w.document, P, LABEL = 'Klasik Sistem';
  function css() {
    if (d.getElementById('aeChStyles')) return;
    var s = d.createElement('style'); s.id = 'aeChStyles';
    s.textContent =
      '.aech{max-width:1080px;margin:0 auto;color:#e8f1ff;font:500 14px/1.55 Inter,system-ui,sans-serif}' +
      '.aech-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.aech-tab{border:1px solid #9bbce33a;background:#0b1424;color:#b9c9e2;border-radius:12px;padding:10px 16px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}' +
      '.aech-tab:hover{border-color:#3d86ff88}.aech-tab.on{background:linear-gradient(135deg,#2c64d8,#3d86ff);color:#fff;border-color:transparent}' +
      '.aech-card{background:#0b1424;border:1px solid #9bbce32b;border-radius:16px;padding:18px;margin-bottom:16px}.aech-card h3{margin:0 0 12px;color:#75ddff;font:800 16px Inter,system-ui,sans-serif}' +
      '.aech-tools{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}.aech-tools input,.aech-tools select{background:#071020;border:1px solid #9bbce33a;border-radius:10px;color:#e8f1ff;padding:9px 12px;font:500 13px Inter,system-ui,sans-serif;min-width:180px}' +
      '.aech-btn{border:1px solid #9bbce33a;background:#102039;color:#e8f1ff;border-radius:10px;padding:9px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aech-btn:hover{border-color:#3d86ff}' +
      '#aePanelStage .aech .project-item{display:flex;align-items:center;gap:10px;background:#071020!important;border:1px solid #9bbce324!important;border-radius:12px;padding:11px 14px;margin:8px 0;color:#e8f1ff!important}' +
      '.aech .project-actions{display:flex;gap:6px}.aech .project-actions span{cursor:pointer;padding:5px 8px;border-radius:8px;background:#ffffff0d}.aech .project-actions span:hover{background:#3d86ff44}' +
      '.aech-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}.aech-tile{text-align:left;cursor:pointer;background:#071020;border:1px solid #9bbce32b;border-radius:14px;padding:14px;color:#e8f1ff;font-family:inherit;display:flex;flex-direction:column;gap:3px;transition:transform .15s,border-color .15s}' +
      '.aech-tile:hover{transform:translateY(-2px);border-color:#3d86ff}.aech-tile b{font:800 14px Inter,system-ui,sans-serif}.aech-tile small{color:#9fb1ca}.aech-tile i{font-style:normal;font-size:22px}.aech-grp{margin:14px 0 8px;color:#9fb1ca;font:800 11px Inter,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}' +
      '.aech-count{margin-left:6px;opacity:.8;font-weight:600}';
    d.head.appendChild(s);
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var GRP = { CORE: 'Çekirdek', CREATE: 'Yaratıcı', PLATFORM: 'Platform', ADVANCED: 'Gelişmiş', ACCOUNT: 'Hesap' };
  var FALLBACK = [
    { group: 'CREATE', icon: '🧊', name: 'Aethrion 3D Studio', desc: '90+ şekil, .glb indir', action: 'open3DBuilder' },
    { group: 'CREATE', icon: '🎬', name: 'Video Editör', desc: 'Timeline + trim', action: 'openVideoEditor' },
    { group: 'PLATFORM', icon: '💼', name: 'İş İlanları Mağazası', desc: 'İlan ver, iş kabul et', action: 'openJobMarket' },
    { group: 'PLATFORM', icon: '🛒', name: 'AETHRION Puan Mağazası', desc: 'Kazan, harca', action: 'openMarket' },
    { group: 'ADVANCED', icon: '📋', name: 'Logs Sistemi', desc: 'Kayıtlar', action: 'openLogsPanel' }
  ];
  function run(f) {
    try {
      if (typeof w[f.action] === 'function') { w[f.action](); return; }
      if (P && P.openFeature && P.openFeature(f.name)) return;
      P.note(f.name + ' şu an açılamadı.', 'warning');
    } catch (e) { P.note(f.name + ' açılırken hata: ' + (e && e.message || e), 'error'); }
  }
  function build(label) {
    css(); var st = P.stage();
    P.setHead(st, label, 'Eski çalışan sistem: projeler, arşiv, çöp kutusu ve tüm klasik araçlar', '<button type="button" class="aech-btn" id="aechRefresh">↻ Yenile</button>');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    var list = (Array.isArray(w.FEATURE_LIST) && w.FEATURE_LIST.length ? w.FEATURE_LIST : FALLBACK);
    var groups = {}; list.forEach(function (f) { (groups[f.group] = groups[f.group] || []).push(f); });
    var tools = Object.keys(groups).map(function (g) {
      return '<div class="aech-grp">' + esc(GRP[g] || g) + '</div><div class="aech-grid">' + groups[g].map(function (f) {
        var i = list.indexOf(f);
        return '<button type="button" class="aech-tile" data-i="' + i + '"><i>' + esc(f.icon) + '</i><b>' + esc(f.name) + '</b><small>' + esc(f.desc) + '</small></button>';
      }).join('') + '</div>';
    }).join('');
    body.innerHTML = '<div class="aech">' +
      '<div class="aech-tabs" role="tablist"><button class="aech-tab on" data-t="projects">▤ Projelerim</button><button class="aech-tab" data-t="archive">🗄 Arşiv</button><button class="aech-tab" data-t="trash">🗑 Çöp Kutusu</button><button class="aech-tab" data-t="requests">✉ Proje Talepleri</button><button class="aech-tab" data-t="tools">🧰 Eski Araçlar</button></div>' +
      '<div class="aech-card" data-p="projects"><h3>Projelerim</h3><div class="aech-tools"><input type="search" id="aechQ" placeholder="Proje ara…" aria-label="Proje ara"><button class="aech-btn" data-new="3D">🧊 Yeni 3D</button><button class="aech-btn" data-new="code">⌨ Yeni kod projesi</button></div><div id="projectsList"><p>Yükleniyor…</p></div></div>' +
      '<div class="aech-card" data-p="archive" hidden><h3>Arşiv</h3><div id="archiveList"></div></div>' +
      '<div class="aech-card" data-p="trash" hidden><h3>Çöp Kutusu</h3><p style="color:#9fb1ca;margin:0 0 8px">↩ geri yükler, 🔥 kalıcı siler.</p><div id="trashList"></div></div>' +
      '<div class="aech-card" data-p="requests" hidden><h3>Proje Talepleri</h3><div id="projectRequestsList"></div></div>' +
      '<div class="aech-card" data-p="tools" hidden><h3>Eski Araçlar ve Sistemler</h3>' + tools + '</div></div>';
    var loaders = { projects: 'loadProjects', archive: 'loadArchive', trash: 'loadTrash', requests: 'loadProjectRequests' }, cur = 'projects';
    function load(t) { var fn = w[loaders[t]]; if (typeof fn === 'function') { try { var r = fn(); if (r && r.catch) r.catch(function () {}); } catch (e) {} } else { var c = body.querySelector('[data-p="' + t + '"] div[id]'); if (c) c.innerHTML = '<p>Bu bölüm şu an yüklenemedi.</p>'; } }
    function show(t) {
      cur = t;
      body.querySelectorAll('.aech-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
      body.querySelectorAll('[data-p]').forEach(function (c) { c.hidden = c.dataset.p !== t; });
      if (loaders[t]) load(t);
    }
    body.querySelectorAll('.aech-tab').forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.t); }); });
    body.querySelectorAll('.aech-tile').forEach(function (b) { b.addEventListener('click', function () { run(list[+b.dataset.i]); }); });
    body.querySelectorAll('[data-new]').forEach(function (b) { b.addEventListener('click', function () { run(b.dataset.new === '3D' ? { name: '3D Studio', action: 'open3DBuilder' } : { name: 'Kod Editörü', action: 'openCodeEditor' }); }); });
    P.$('#aechRefresh', st).addEventListener('click', function () { show(cur); });
    P.$('#aechQ', body).addEventListener('input', function (e) {
      var q = e.target.value.toLowerCase();
      body.querySelectorAll('#projectsList .project-item').forEach(function (it) { it.style.display = it.textContent.toLowerCase().indexOf(q) < 0 ? 'none' : ''; });
    });
    show('projects');
    return true;
  }
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin[LABEL] = build; } else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
})(window);
