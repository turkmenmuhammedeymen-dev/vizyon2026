/* AETHRION Operasyon Ekibi — sanal ofis (yalnızca kurucu/admin).
   80 uzman çalışan + Operasyon Yönetmeni. Site ziyaretçilerine açık "AI Workforce" (74 uzman) ayrıdır ve değişmez.
   Kurucu her çalışanı görür; aktif eder, devre dışı bırakır, kapatır, tek başına çalıştırır.
   Arka plan turu GitHub Actions'ta (.github/workflows/aethrion-ops-team.yml) çalışır ve sonuçları aethrionOpsIngest ile iletir.
   Çalışanlar rapor/plan/taslak üretir; dış işlemi insan onayı olmadan yapmaz. */
(function (w, d) {
  'use strict';
  var P = null, CSS_ID = 'aeopCss';
  var DEPT_COLOR = {
    'Yönetim': '#e2be5b', 'Hata Tespiti ve Kalite': '#f98180', 'Altyapı ve Sunucu': '#00ae99', 'Güvenlik': '#f89f72',
    'İletişim ve Mail': '#70e4d7', 'Muhasebe ve Finans': '#49d4ab', 'Müşteri Destek': '#01bb88', 'Pazarlama ve Büyüme': '#ff9d5c',
    'Ürün ve Tasarım': '#67cc8e', 'Veri ve Analiz': '#62d0c0', 'Hukuk ve Uyum': '#b1cbc6', 'Operasyon ve Süreç': '#f0b955',
    'Entegrasyon ve Otomasyon': '#45c6b2', 'GitHub Arka Plan Ekibi': '#9ad15a'
  };
  var STATE_TR = { active: 'Aktif', disabled: 'Devre dışı', stopped: 'Kapalı' };
  var LVL_TR = { ok: 'Temiz', warn: 'Uyarı', fail: 'Hata' };

  function css() {
    if (d.getElementById(CSS_ID)) return; var s = d.createElement('style'); s.id = CSS_ID;
    s.textContent = [
      '.aeop{display:grid;gap:16px;color:#b8d9d2}.aeop h3{margin:0 0 6px;color:#effbf8;font-size:17px}.aeop p{margin:0;color:#94b8b1}',
      '.aeop-card{background:#041e19;border:1px solid #13342e;border-radius:16px;padding:16px 18px;display:grid;gap:12px}',
      '.aeop-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.aeop-stat{background:#021914;border:1px solid #13342e;border-radius:12px;padding:12px}.aeop-stat b{display:block;font-size:24px;color:#70e4d7}.aeop-stat small{color:#94b8b1}',
      '.aeop textarea,.aeop input[type=search],.aeop select{width:100%;box-sizing:border-box;background:#001411;color:#e2f5f1;border:1px solid #084941;border-radius:12px;padding:11px 12px;font:15px Inter,system-ui,sans-serif}.aeop textarea{min-height:90px;resize:vertical}',
      '.aeop-btn{border:1px solid #084941;background:#082621;color:#e2f5f1;border-radius:11px;padding:9px 14px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}.aeop-btn:hover{border-color:#00ae99}.aeop-btn.pri{background:linear-gradient(135deg,#007f6e,#00a28e);border-color:transparent}.aeop-btn.dng{border-color:#6c2527;color:#ffc5c2}.aeop-btn.ok{border-color:#166b57;color:#c6eee2}.aeop-btn:disabled{opacity:.5;cursor:default}',
      '.aeop-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.aeop-row>.grow{flex:1 1 220px;min-width:0}',
      '.aeop-note{font-size:12px;color:#719a91}.aeop-ok{color:#49d4ab}.aeop-bad{color:#f98180}.aeop-warn{color:#f0b955}',
      /* ofis */
      '.aeop-office{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px}',
      '.aeop-room{background:linear-gradient(180deg,#07231e,#021914);border:1px solid #13342e;border-radius:14px;overflow:hidden}',
      '.aeop-room-h{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#011813;border-bottom:1px solid #13342e;font:800 11px Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase}.aeop-room-h i{width:9px;height:9px;border-radius:2px;display:inline-block}.aeop-room-h span{margin-left:auto;color:#719a91;letter-spacing:0;text-transform:none;font-weight:600}',
      '.aeop-floor{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px 6px;align-items:start;padding:12px;background:repeating-linear-gradient(0deg,#051f1b 0 31px,#031c18 31px 32px),#051f1b}',
      '.aeop-desk{all:unset;box-sizing:border-box;cursor:pointer;display:grid;justify-items:center;gap:2px;padding:4px 2px 6px;border-radius:10px;position:relative;text-align:center}',
      '.aeop-desk:focus-visible,.aeop-desk:hover{background:#ffffff10;outline:1px solid #00ae99}.aeop-desk.sel{background:#007f6e26;outline:1px solid #00ae99}',
      '.aeop-av{width:44px;height:58px;image-rendering:pixelated;shape-rendering:crispEdges}',
      '.aeop-mon{width:30px;height:12px;border-radius:2px;background:#12332d;border:1px solid #07685c;margin-top:-6px;position:relative}.aeop-mon:after{content:"";position:absolute;inset:2px;background:var(--c,#00ae99);opacity:.75;border-radius:1px}',
      '.aeop-tag{font:700 9.5px/1.2 ui-monospace,Menlo,monospace;color:#c6eee2;background:#0c2a23;border:1px solid #166b57;border-radius:3px;padding:2px 4px;max-width:104px;white-space:normal;word-break:break-word;text-align:center}',
      '.aeop-dot{position:absolute;top:3px;right:8px;width:12px;height:12px;border-radius:50%;border:2px solid #021914;background:#49d4ab}',
      '.aeop-desk.disabled .aeop-av,.aeop-desk.stopped .aeop-av{filter:grayscale(1) brightness(.6)}.aeop-desk.disabled .aeop-tag,.aeop-desk.stopped .aeop-tag{color:#719a91;background:#05201b;border-color:#084941}',
      '.aeop-desk.disabled .aeop-dot{background:#719a91}.aeop-desk.stopped .aeop-dot{background:#f98180}.aeop-desk.warn .aeop-dot{background:#f0b955}.aeop-desk.fail .aeop-dot{background:#f98180}',
      '.aeop-desk.running .aeop-av{animation:aeopBob .5s steps(2) infinite}.aeop-desk.running .aeop-dot{background:#70e4d7;animation:aeopPulse 1s infinite}',
      '@keyframes aeopBob{50%{transform:translateY(-2px)}}@keyframes aeopPulse{50%{opacity:.35}}',
      '.aeop-boss{border-color:#6b5920;background:linear-gradient(180deg,#2a2410,#021914)}.aeop-boss .aeop-floor{background:#041714;grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}.aeop-boss .aeop-av{width:56px;height:74px}.aeop-boss .aeop-tag{max-width:120px;color:#f6e3a7;background:#2a2410;border-color:#6b5920}',
      /* ayrıntı */
      '.aeop-detail{border-color:#084941}.aeop-detail h3{display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
      '.aeop-chip{display:inline-block;border-radius:999px;padding:3px 10px;font:700 11px Inter,system-ui,sans-serif;border:1px solid #084941;background:#021914;color:#c2e8e0}.aeop-chip.active{color:#c6eee2;border-color:#166b57;background:#0c2a23}.aeop-chip.disabled{color:#bcd3ce}.aeop-chip.stopped{color:#ffc5c2;border-color:#6c2527;background:#291414}',
      '.aeop-out{white-space:pre-wrap;line-height:1.65;background:#021914;border:1px solid #13342e;border-radius:12px;padding:12px 14px;color:#cbebe4;font-size:14px;max-height:380px;overflow:auto}',
      '.aeop-term{background:#04100d;border:1px solid #1e3e33;border-radius:12px;padding:10px 12px;font:12px/1.6 ui-monospace,Menlo,monospace;color:#8be4aa;max-height:210px;overflow:auto}.aeop-term div.w{color:#f0d78f}.aeop-term div.f{color:#fa9f9c}.aeop-term time{color:#488a6e;margin-right:8px}',
      '.aeop-find{display:grid;gap:6px}.aeop-find div{background:#021914;border:1px solid #13342e;border-radius:10px;padding:8px 10px;font-size:13px}.aeop-find b{margin-right:6px}',
      '.aeop-tbl{width:100%;border-collapse:collapse;font-size:13px}.aeop-tbl td,.aeop-tbl th{padding:7px 8px;border-bottom:1px solid #13342e;text-align:left;color:#a8ccc4}',
      '.aeop details{background:#021914;border:1px solid #13342e;border-radius:12px;padding:10px 14px}.aeop summary{cursor:pointer;font-weight:700;color:#e2f5f1}',
      '#aePanelStage .aeop table,#aePanelStage .aeop tr,#aePanelStage .aeop td,#aePanelStage .aeop th,#aePanelStage .aeop tbody{background:transparent!important;color:#a8ccc4!important;box-shadow:none!important}#aePanelStage .aeop button{font-family:Inter,system-ui,sans-serif}',
      '@media (prefers-reduced-motion:reduce){.aeop-desk.running .aeop-av,.aeop-desk.running .aeop-dot{animation:none}}'
    ].join('\n');
    d.head.appendChild(s);
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function msg(e) { return String((e && (e.message || e.error)) || e || 'Hata').slice(0, 220); }
  function user() { try { return w.Parse.User.current(); } catch (_) { return null; } }
  function allowed() { var u = user(), r = u && String(u.get('role') || '').toLowerCase(); return r === 'founder' || r === 'admin'; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function ago(iso) {
    if (!iso) return 'henüz çalışmadı'; var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 90) return 'az önce'; if (s < 5400) return Math.round(s / 60) + ' dk önce'; if (s < 129600) return Math.round(s / 3600) + ' sa önce'; return Math.round(s / 86400) + ' gün önce';
  }
  /* Piksel çalışan: kimlikten üretilir (aynı çalışan hep aynı görünür). 12x16 ızgara. */
  function avatar(x, big) {
    var h = hash(x.id), skins = ['#f1c99f', '#dfaa78', '#c58b5b', '#8d5a3a', '#f5d7b8'], hairs = ['#2b1d12', '#593a1d', '#031512', '#af692b', '#d9b34a', '#727f79'];
    var skin = skins[h % 5], hair = hairs[(h >> 3) % 6], shirt = DEPT_COLOR[x.department] || '#00ae99', pants = '#163831';
    var long = ((h >> 7) % 3) === 0, glasses = ((h >> 9) % 4) === 0, boss = x.id === 'ops_director';
    var r = [];
    function px(cx, cy, cw, ch, f) { r.push('<rect x="' + cx + '" y="' + cy + '" width="' + cw + '" height="' + ch + '" fill="' + f + '"/>'); }
    px(3, 0, 6, 2, hair); px(2, 2, 1, long ? 6 : 2, hair); px(9, 2, 1, long ? 6 : 2, hair);
    px(3, 2, 6, 5, skin); px(3, 2, 6, 1, hair);
    px(4, 4, 1, 1, '#031512'); px(7, 4, 1, 1, '#031512');
    if (glasses) { px(3, 4, 3, 1, '#87ddd0'); px(6, 4, 3, 1, '#87ddd0'); px(4, 4, 1, 1, '#031512'); px(7, 4, 1, 1, '#031512'); }
    px(5, 6, 2, 1, '#a55');
    px(2, 7, 8, 5, shirt); px(1, 8, 1, 4, shirt); px(10, 8, 1, 4, shirt); px(1, 12, 1, 1, skin); px(10, 12, 1, 1, skin);
    if (boss) { px(5, 7, 2, 4, '#f6e3a7'); px(5, 7, 2, 1, '#c33'); }
    px(3, 12, 3, 3, pants); px(6, 12, 3, 3, pants); px(3, 15, 3, 1, '#031512'); px(6, 15, 3, 1, '#031512');
    return '<svg class="aeop-av" viewBox="0 0 12 16" aria-hidden="true">' + r.join('') + '</svg>';
  }

  var S = null; /* panel durumu */

  function logLine(kind, text) {
    if (!S) return; var t = new Date();
    var html = '<time>' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2) + '</time>' + esc(text);
    (S.logs = S.logs || []).push([kind || '', html]); if (S.logs.length > 200) S.logs.shift();
    if (S.term) { var line = d.createElement('div'); if (kind) line.className = kind; line.innerHTML = html; S.term.appendChild(line); S.term.scrollTop = S.term.scrollHeight; }
  }
  function allWorkers() { return [S.cat.director].concat(S.cat.workers); }
  function byId(id) { return allWorkers().filter(function (x) { return x.id === id; })[0]; }
  function findingsOf(id) { return ((S.activity && S.activity.report && S.activity.report.findings) || []).filter(function (f) { return f.workerId === id; }); }

  function build(label) {
    css(); var st = P.stage();
    P.setHead(st, label, '80 uzman çalışan + Operasyon Yönetmeni · sanal ofis, GitHub arka plan turu ve çalışan kontrolü', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    if (!allowed()) { body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Yalnızca kurucu ve admin</h3><p>Operasyon ekibi siteyi yönetmek için tasarlandı; bu hesabın yetkisi yok. Ziyaretçilere açık uzman ekibi için "AETHRION AI Workforce" bölümünü kullanın.</p></div></div>'; return true; }
    body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Ofis hazırlanıyor…</h3></div></div>';
    Promise.all([
      w.Parse.Cloud.run('aethrionOpsCatalog'),
      w.Parse.Cloud.run('aethrionOpsActivity').catch(function () { return { success: false }; })
    ]).then(function (res) {
      var cat = res[0]; if (!cat || !cat.success) throw new Error('Katalog alınamadı.');
      S = { cat: cat, activity: res[1] && res[1].success ? res[1] : null, body: body, sel: null, task: [], q: '', dept: '' };
      paint();
    }).catch(function (e) {
      body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Operasyon ekibi açılamadı</h3><p>' + esc(msg(e)) + '</p><p class="aeop-note">Back4App\'e güncel <code>back4app/main.js</code> dosyasını yükleyip deploy ettiğinizden emin olun.</p></div></div>';
    });
    return true;
  }

  function desk(x) {
    var f = findingsOf(x.id), lvl = f.some(function (z) { return z.level === 'fail'; }) ? 'fail' : (f.some(function (z) { return z.level === 'warn'; }) ? 'warn' : '');
    var cls = 'aeop-desk ' + x.state + (lvl && x.state === 'active' ? ' ' + lvl : '') + (S.running && S.running[x.id] ? ' running' : '') + (S.sel === x.id ? ' sel' : '');
    return '<button type="button" class="' + cls + '" data-id="' + esc(x.id) + '" style="--c:' + (DEPT_COLOR[x.department] || '#00ae99') + '" title="' + esc(x.name + ' — ' + STATE_TR[x.state]) + '">'
      + '<span class="aeop-dot"></span>' + avatar(x) + '<span class="aeop-mon"></span><span class="aeop-tag">' + esc(x.name) + '</span></button>';
  }

  function paint() {
    var cat = S.cat, workers = cat.workers, act = S.activity, rep = act && act.report;
    var n = { active: 0, disabled: 0, stopped: 0 }; allWorkers().forEach(function (x) { n[x.state] = (n[x.state] || 0) + 1; });
    var depts = {}; workers.forEach(function (x) { (depts[x.department] = depts[x.department] || []).push(x); });
    var q = S.q.toLocaleLowerCase('tr-TR');
    function match(x) { return (!q || (x.name + ' ' + x.mission + ' ' + x.department).toLocaleLowerCase('tr-TR').indexOf(q) !== -1) && (!S.dept || S.dept === x.department); }
    var rooms = '';
    Object.keys(depts).forEach(function (dn) {
      var l = depts[dn].filter(match); if (!l.length) return;
      var on = l.filter(function (x) { return x.state === 'active'; }).length;
      rooms += '<div class="aeop-room"><div class="aeop-room-h" style="color:' + (DEPT_COLOR[dn] || '#c2e8e0') + '"><i style="background:' + (DEPT_COLOR[dn] || '#00ae99') + '"></i>' + esc(dn) + '<span>' + on + '/' + l.length + ' aktif</span></div><div class="aeop-floor">' + l.map(desk).join('') + '</div></div>';
    });
    var lastTour = rep ? ago(rep.checkedAt) : 'henüz yok';
    var audits = act && Array.isArray(act.audits) ? act.audits : [];
    var auditHtml = '<div class="aeop-card"><h3>Son görevler ve analiz kayıtları</h3>'
      + (audits.length ? '<div class="aeop-find">' + audits.map(function (a) {
        var stateLabel = a.state === 'completed' ? 'Tamamlandı' : (a.state === 'partial' ? 'Kısmi' : 'Başarısız');
        var stateClass = a.state === 'completed' ? 'aeop-ok' : (a.state === 'partial' ? 'aeop-warn' : 'aeop-bad');
        var names = (a.workers || []).map(function (id) { var worker = byId(id); return worker ? worker.name : id; }).join(', ');
        return '<div><b class="' + stateClass + '">' + stateLabel + '</b> ' + esc(a.ok || 0) + ' başarılı · ' + esc(a.failed || 0) + ' başarısız'
          + '<br><span class="aeop-note">' + esc(names || 'Çalışan bilgisi yok') + ' · ' + esc(a.at ? new Date(a.at).toLocaleString('tr-TR') : 'Tarih yok') + '</span></div>';
      }).join('') + '</div>' : '<p class="aeop-note">Henüz görev geçmişi bulunmuyor veya geçmiş kayıtları okunamadı.</p>')
      + '</div>';
    S.body.innerHTML = '<div class="aeop">'
      + '<div class="aeop-stats"><div class="aeop-stat"><b>' + (cat.workerCount + 1) + '</b><small>çalışan + yönetmen</small></div><div class="aeop-stat"><b>' + n.active + '</b><small>aktif</small></div><div class="aeop-stat"><b>' + (n.disabled + n.stopped) + '</b><small>devre dışı / kapalı</small></div>'
      + '<div class="aeop-stat"><b>' + (rep ? rep.summary.fail + rep.summary.warn : '—') + '</b><small>açık bulgu (GitHub turu)</small></div><div class="aeop-stat"><b style="font-size:16px;line-height:1.7">' + esc(lastTour) + '</b><small>son arka plan turu</small></div></div>'
      + '<div class="aeop-card"><div class="aeop-row"><input type="search" class="grow" id="aeopQ" placeholder="Çalışan ara…" aria-label="Çalışan ara" value="' + esc(S.q) + '">'
      + '<select id="aeopDept" aria-label="Bölüm" style="max-width:260px"><option value="">Tüm bölümler</option>' + cat.departments.map(function (dn) { return '<option' + (S.dept === dn ? ' selected' : '') + '>' + esc(dn) + '</option>'; }).join('') + '</select>'
      + '<button class="aeop-btn ok" data-bulk="active">Hepsini aktif et</button><button class="aeop-btn dng" data-bulk="disabled">Hepsini devre dışı bırak</button><button class="aeop-btn dng" data-bulk="stopped">Hepsini kapat (toplu iptal)</button><button class="aeop-btn" data-bulk="limit">Tümüne günlük limit</button></div>'
      + '<p class="aeop-note">Bir çalışana tıkla: ayrıntı, kontrol düğmeleri ve son GitHub bulguları aşağıda açılır. Yeşil nokta aktif, gri devre dışı, kırmızı kapalı/hata, sarı uyarı.</p></div>'
      + '<div class="aeop-room aeop-boss"><div class="aeop-room-h" style="color:#e2be5b"><i style="background:#e2be5b"></i>Yönetim odası<span>' + STATE_TR[cat.director.state] + '</span></div><div class="aeop-floor">' + desk(cat.director) + '</div></div>'
      + '<div class="aeop-office">' + (rooms || '<p>Eşleşen çalışan yok.</p>') + '</div>'
      + '<div id="aeopDetail"></div>'
      + '<div class="aeop-card"><h3>Görev ver</h3><p>Görevi yaz; Yönetmen uygun bölümleri seçsin ya da çalışan ayrıntısından en fazla ' + cat.maxWorkersPerTask + ' çalışanı göreve ekle. Devre dışı çalışanlar görev almaz.</p>'
      + '<textarea id="aeopTask" maxlength="4000" placeholder="@ile çalışan etiketle (örn: @Uptime). Örn: Sitede son günlerde yavaşlama ve hata var mı? Güvenlik ve altyapı açısından neye bakmalıyım?" aria-label="Görev"></textarea>'
      + '<div class="aeop-row"><button class="aeop-btn pri" id="aeopRun">Yönetmene ver</button><span class="aeop-note" id="aeopSel"></span></div><div id="aeopOut"></div></div>'
      + '<div class="aeop-card"><h3>Canlı terminal</h3><div class="aeop-term" id="aeopTerm" role="log" aria-live="polite"></div></div>'
      + '<div class="aeop-card"><h3>GitHub arka plan turu</h3>' + reportHtml(rep, act) + '</div>'
      + auditHtml
      + '<div class="aeop-card"><h3>Sistem sağlığı (gerçek ölçüm)</h3><p>Sayfa erişimi, yanıt süresi, güvenlik başlıkları ve Back4App kayıt sayıları sunucudan salt-okunur ölçülür.</p><div class="aeop-row"><button class="aeop-btn" id="aeopHealth">Şimdi ölç</button></div><div id="aeopHealthOut"></div></div>'
      + '<p class="aeop-note">Çalışanlar rapor, plan ve taslak üretir; mail göndermek, depoyu değiştirmek gibi eylemler için JARVIS / AETHRION AI bağlantıları kullanılır ve her yazma eylemi onayınla yapılır.</p></div>';
    S.term = S.body.querySelector('#aeopTerm');
    (S.logs || []).forEach(function (l) { var line = d.createElement('div'); if (l[0]) line.className = l[0]; line.innerHTML = l[1]; S.term.appendChild(line); });
    S.term.scrollTop = S.term.scrollHeight;
    if (!S.started) {
      S.started = true; logLine('', 'Ofis açıldı: ' + (cat.workerCount + 1) + ' çalışan, ' + n.active + ' aktif.');
      if (rep) logLine(rep.summary.fail ? 'f' : (rep.summary.warn ? 'w' : ''), 'Son GitHub turu: ' + rep.summary.ok + ' temiz, ' + rep.summary.warn + ' uyarı, ' + rep.summary.fail + ' hata (' + ago(rep.checkedAt) + ').');
      else logLine('w', 'Henüz GitHub arka plan turu raporu yok.');
    }
    updSel(); detail(); bind();
  }

  function reportHtml(rep, act) {
    var setup = '<p class="aeop-note">Kurulum: GitHub depo ayarlarında <b>Secrets</b> altına <code>OPS_INGEST_TOKEN</code>, <code>B4A_APP_ID</code>, <code>B4A_JS_KEY</code> ekleyin; Back4App ortam değişkenlerine aynı değerle <code>AETHRION_OPS_INGEST_TOKEN</code> yazın. Workflow: <code>.github/workflows/aethrion-ops-team.yml</code> (saatte bir ve elle çalıştırılabilir).</p>';
    if (!rep) return '<p>Henüz rapor alınmadı. ' + (S.cat.ingestConfigured ? 'Workflow bir sonraki turda raporu gönderecek; GitHub → Actions → "AETHRION Operasyon Ekibi" → Run workflow ile hemen başlatabilirsiniz.' : 'Sunucuda <code>AETHRION_OPS_INGEST_TOKEN</code> tanımlı değil.') + '</p>' + setup;
    var rank = { fail: 0, warn: 1, ok: 2 }, f = rep.findings.slice().sort(function (a, b) { return rank[a.level] - rank[b.level]; }).slice(0, 40);
    var nm = function (id) { var x = byId(id); return x ? x.name : id; };
    return '<p><b class="' + (rep.summary.fail ? 'aeop-bad' : (rep.summary.warn ? 'aeop-warn' : 'aeop-ok')) + '">' + rep.summary.fail + ' hata · ' + rep.summary.warn + ' uyarı · ' + rep.summary.ok + ' temiz</b> · ' + esc(ago(rep.checkedAt)) + (rep.commit ? ' · commit ' + esc(String(rep.commit).slice(0, 7)) : '') + '</p>'
      + '<div class="aeop-find">' + f.map(function (z) { return '<div><b class="' + (z.level === 'fail' ? 'aeop-bad' : (z.level === 'warn' ? 'aeop-warn' : 'aeop-ok')) + '">' + LVL_TR[z.level] + '</b><b>' + esc(nm(z.workerId)) + '</b>' + esc(z.title) + (z.detail ? '<br><span class="aeop-note">' + esc(z.detail) + '</span>' : '') + '</div>'; }).join('') + '</div>' + setup;
  }

  function updSel() {
    var el = S.body.querySelector('#aeopSel'); if (!el) return;
    el.textContent = S.task.length ? S.task.length + ' çalışan göreve eklendi: ' + S.task.map(function (id) { var x = byId(id); return x ? x.name : id; }).join(', ') : 'Seçim yok: Yönetmen belirler.';
  }

  function detail() {
    var host = S.body.querySelector('#aeopDetail'); if (!host) return;
    var x = S.sel && byId(S.sel);
    if (!x) { host.innerHTML = ''; return; }
    var f = findingsOf(x.id), running = S.running && S.running[x.id], inTask = S.task.indexOf(x.id) !== -1;
    host.innerHTML = '<div class="aeop-card aeop-detail"><h3>' + esc(x.name) + ' <span class="aeop-chip ' + x.state + '">' + STATE_TR[x.state] + '</span><span class="aeop-chip">' + esc(x.department) + '</span></h3>'
      + '<p>' + esc(x.mission) + '</p>'
      + '<p class="aeop-note">Son çalışma: ' + esc(ago(x.lastRunAt)) + (x.lastStatus ? ' · sonuç: ' + esc(LVL_TR[x.lastStatus] || x.lastStatus) : '') + ' · toplam ' + (x.runs || 0) + ' tur' + (x.lastSummary ? ' · “' + esc(x.lastSummary) + '”' : '') + '</p>'
      + '<p class="aeop-note">Günlük kredi limiti: ' + (x.dailyLimit > 0 ? x.dailyLimit + ' görev · bugün kullanılan ' + (x.dayRuns || 0) : 'sınırsız') + '</p>'
      + '<div class="aeop-row">'
      + '<button class="aeop-btn" data-act="limit">Limit koy</button>'
      + '<button class="aeop-btn ok" data-act="active"' + (x.state === 'active' ? ' disabled' : '') + '>Aktif et</button>'
      + '<button class="aeop-btn" data-act="disabled"' + (x.state === 'disabled' ? ' disabled' : '') + '>Devre dışı bırak</button>'
      + '<button class="aeop-btn dng" data-act="stopped"' + (x.state === 'stopped' ? ' disabled' : '') + '>Kapat</button>'
      + '<button class="aeop-btn pri" data-act="run"' + (x.state !== 'active' || running ? ' disabled' : '') + '>' + (running ? 'Çalışıyor…' : 'Çalıştır') + '</button>'
      + (x.id !== 'ops_director' ? '<button class="aeop-btn" data-act="task">' + (inTask ? 'Görevden çıkar' : 'Göreve ekle') + '</button>' : '') + '</div>'
      + (f.length ? '<div class="aeop-find">' + f.map(function (z) { return '<div><b class="' + (z.level === 'fail' ? 'aeop-bad' : (z.level === 'warn' ? 'aeop-warn' : 'aeop-ok')) + '">' + LVL_TR[z.level] + '</b>' + esc(z.title) + (z.detail ? '<br><span class="aeop-note">' + esc(z.detail) + '</span>' : '') + '</div>'; }).join('') + '</div>' : '<p class="aeop-note">Bu çalışan için son GitHub turunda bulgu yok.</p>')
      + '<div id="aeopWOut">' + (S.out && S.out.id === x.id ? S.out.html : '') + '</div></div>';
  }

  function setLimit(ids, limit, all) {
    if (!(limit >= 0 && limit <= 1000) || Math.floor(limit) !== limit) { P.note('Limit 0 ile 1000 arasında tam sayı olmalı.', 'warning'); return Promise.resolve(); }
    return w.Parse.Cloud.run('aethrionOpsSetLimit', all ? { all: true, limit: limit } : { workerIds: ids, limit: limit }).then(function (r) {
      if (!r || !r.success) throw new Error('Limit kaydedilemedi.');
      allWorkers().forEach(function (x) { if (all || ids.indexOf(x.id) !== -1) x.dailyLimit = limit; });
      logLine('', (all ? 'Tüm ekip' : (byId(ids[0]) || {}).name) + ' günlük limit: ' + (limit || 'sınırsız'));
      paint();
    }).catch(function (e) { P.note(msg(e), 'error'); logLine('f', 'Hata: ' + msg(e)); });
  }
  /* @mention: görev metnindeki @ad ifadelerini aktif çalışanlarla eşleştirir. */
  function mentions(text) {
    var out = [], norm = function (z) { return String(z).toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/[^a-z0-9ğüşöçi]/g, ''); };
    (String(text).match(/@[^\s,.;:!?]+/g) || []).forEach(function (m) {
      var tok = norm(m.slice(1)); if (tok.length < 3) return;
      var hit = allWorkers().filter(function (x) { return x.id !== 'ops_director' && x.state === 'active' && (norm(x.id) === tok || norm(x.name).indexOf(tok) === 0 || x.name.split(/\s+/).some(function (p) { return norm(p).indexOf(tok) === 0; })); })[0];
      if (hit && out.indexOf(hit.id) === -1) out.push(hit.id);
    });
    return out;
  }

  function setState(ids, state, all) {
    var label = STATE_TR[state];
    return w.Parse.Cloud.run('aethrionOpsSetState', all ? { all: true, state: state } : { workerIds: ids, state: state }).then(function (r) {
      if (!r || !r.success) throw new Error('Durum değiştirilemedi.');
      allWorkers().forEach(function (x) { if (all || ids.indexOf(x.id) !== -1) x.state = state; });
      logLine(state === 'stopped' ? 'f' : (state === 'disabled' ? 'w' : ''), (all ? 'Tüm ekip' : ids.map(function (id) { var x = byId(id); return x ? x.name : id; }).join(', ')) + ' → ' + label);
      S.cat.activeCount = allWorkers().filter(function (x) { return x.state === 'active'; }).length;
      paint();
    }).catch(function (e) { P.note(msg(e), 'error'); logLine('f', 'Hata: ' + msg(e)); });
  }

  function runWorker(x) {
    S.running = S.running || {}; S.running[x.id] = true; paint();
    logLine('', x.name + ' çalıştırılıyor…');
    var task = 'Kendi uzmanlık alanında sitenin şu anki durumunu denetle. Somut bulgular, kanıt/varsayım ve önerilen eylemleri ver.';
    return w.Parse.Cloud.run('aethrionOpsRun', { task: task, workerIds: [x.id] }).then(function (r) {
      var res = (r.workers || [])[0] || {};
      x.lastRunAt = new Date().toISOString(); x.lastStatus = res.success ? 'ok' : 'fail'; x.runs = (x.runs || 0) + 1; x.lastSummary = task.slice(0, 60);
      S.out = { id: x.id, html: res.success ? '<div class="aeop-out">' + esc(res.reply) + '</div>' : '<p class="aeop-bad">' + esc(res.error || 'Çalışan yanıt veremedi.') + '</p>' };
      logLine(res.success ? '' : 'f', x.name + (res.success ? ' raporunu tamamladı.' : ' yanıt veremedi.'));
    }).catch(function (e) {
      S.out = { id: x.id, html: '<p class="aeop-bad">' + esc(msg(e)) + '</p>' }; logLine('f', x.name + ': ' + msg(e));
    }).then(function () { S.running[x.id] = false; paint(); });
  }

  function bind() {
    var b = S.body;
    b.querySelector('#aeopQ').oninput = function (e) { S.q = e.target.value; var pos = e.target.selectionStart; paint(); var el = S.body.querySelector('#aeopQ'); el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} };
    b.querySelector('#aeopDept').onchange = function (e) { S.dept = e.target.value; paint(); };
    b.onclick = function (e) {
      var t = e.target.closest('button'); if (!t || !b.contains(t)) return;
      if (t.hasAttribute('data-bulk')) {
        var st = t.getAttribute('data-bulk');
        if (st === 'limit') { var lv = w.prompt('Tüm çalışanlar için günlük görev limiti (0 = sınırsız):', '20'); if (lv === null) return; return setLimit([], Number(lv), true); }
        if (st === 'stopped') { if (!w.confirm('Tüm ekip kapatılsın mı? Çalışan görevler iptal edilir ve arka plan turları durur.')) return; S.task = []; setState([], st, true); return; }
        if (st === 'disabled' && !w.confirm('Tüm ekip devre dışı bırakılsın mı? Görev ve arka plan turları çalışmaz.')) return;
        setState([], st, true); return;
      }
      if (t.classList.contains('aeop-desk')) { S.sel = t.getAttribute('data-id'); S.out = null; paint(); var dl = S.body.querySelector('#aeopDetail'); if (dl && dl.scrollIntoView) { try { dl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {} } return; }
      var act = t.getAttribute('data-act'), x = S.sel && byId(S.sel); if (!act || !x) return;
      if (act === 'run') return runWorker(x);
      if (act === 'limit') { var lv2 = w.prompt(x.name + ' için günlük görev limiti (0 = sınırsız):', String(x.dailyLimit || 0)); if (lv2 === null) return; return setLimit([x.id], Number(lv2), false); }
      if (act === 'task') {
        var i = S.task.indexOf(x.id);
        if (i !== -1) S.task.splice(i, 1); else if (x.state !== 'active') { P.note('Devre dışı çalışan göreve eklenemez; önce aktif edin.', 'warning'); return; } else if (S.task.length < S.cat.maxWorkersPerTask) S.task.push(x.id); else { P.note('En fazla ' + S.cat.maxWorkersPerTask + ' çalışan seçilebilir.', 'warning'); return; }
        updSel(); detail(); return;
      }
      if (act === 'disabled' || act === 'stopped') { var j = S.task.indexOf(x.id); if (j !== -1) S.task.splice(j, 1); }
      setState([x.id], act, false);
    };
    b.querySelector('#aeopHealth').onclick = async function (e) {
      var btn = e.currentTarget, out = b.querySelector('#aeopHealthOut'); btn.disabled = true; out.innerHTML = '<p>Ölçülüyor…</p>'; logLine('', 'Sağlık ölçümü başladı.');
      try {
        var r = await w.Parse.Cloud.run('aethrionOpsHealth'); if (!r || !r.success) throw new Error((r && r.error) || 'Ölçüm yapılamadı.');
        var h = r.health, sm = h.summary;
        out.innerHTML = '<p><b class="' + (sm.state === 'sağlıklı' ? 'aeop-ok' : 'aeop-bad') + '">Genel durum: ' + esc(sm.state) + '</b> · ' + sm.total + ' sayfa, ' + sm.down + ' erişilemeyen, ' + sm.slow + ' yavaş</p>'
          + '<table class="aeop-tbl"><tr><th>Sayfa</th><th>Durum</th><th>Süre</th><th>CSP</th><th>HSTS</th></tr>' + h.pages.map(function (p) { var ok = p.status >= 200 && p.status < 400; return '<tr><td>' + esc(p.page) + '</td><td class="' + (ok ? 'aeop-ok' : 'aeop-bad') + '">' + esc(p.status || 'yok') + '</td><td>' + p.ms + ' ms</td><td>' + (p.csp ? '✓' : '—') + '</td><td>' + (p.hsts ? '✓' : '—') + '</td></tr>'; }).join('') + '</table>'
          + '<p class="aeop-note">Kayıt sayıları: ' + Object.keys(h.counts).map(function (k) { return esc(k) + ' ' + (h.counts[k] == null ? '?' : h.counts[k]); }).join(' · ') + ' · ' + esc(new Date(h.checkedAt).toLocaleString('tr-TR')) + '</p>';
        logLine(sm.state === 'sağlıklı' ? '' : 'f', 'Sağlık: ' + sm.state + ' (' + sm.down + ' erişilemeyen, ' + sm.slow + ' yavaş).');
      } catch (er) { out.innerHTML = '<p class="aeop-bad">' + esc(msg(er)) + '</p>'; logLine('f', msg(er)); }
      btn.disabled = false;
    };
    b.querySelector('#aeopRun').onclick = async function (e) {
      var btn = e.currentTarget, task = b.querySelector('#aeopTask').value.trim(), out = b.querySelector('#aeopOut');
      if (!task) { P.note('Önce görevi yaz.', 'warning'); return; }
      btn.disabled = true; out.innerHTML = '<p>Yönetmen görevi dağıtıyor, çalışanlar raporluyor… (30–90 sn sürebilir)</p>'; logLine('', 'Yönetmen görevi aldı: ' + task.slice(0, 80));
      var held = S.task.slice(); mentions(task).forEach(function (id) { if (held.indexOf(id) === -1 && held.length < S.cat.maxWorkersPerTask) held.push(id); });
      held.forEach(function (id) { S.running = S.running || {}; S.running[id] = true; });
      try {
        var r = await w.Parse.Cloud.run('aethrionOpsRun', { task: task, workerIds: held });
        var h = '<p class="aeop-note">' + esc(r.directorPlan || '') + ' · Durum: ' + esc(r.taskState) + '</p>';
        if (r.brief) h += '<h3>Yönetmen özeti</h3><div class="aeop-out">' + esc(r.brief) + '</div>';
        if (r.directorError) h += '<p class="aeop-warn">Yönetmen raporları birleştiremedi: ' + esc(r.directorError) + '</p>';
        if (r.success === false) h += '<p class="aeop-bad">Hiçbir çalışan başarılı yanıt üretemedi. Aşağıdaki hata kodlarını kontrol edin.</p>';
        h += '<h3>Çalışan raporları</h3>' + r.workers.map(function (x) { return '<details' + (x.success && r.workers.length === 1 ? ' open' : '') + '><summary>' + esc(x.workerName) + ' <small style="color:#719a91">· ' + esc(x.department) + (x.success ? '' : ' · yanıt yok') + '</small></summary>' + (x.success ? '<div class="aeop-out">' + esc(x.reply) + '</div>' : '<p class="aeop-bad">' + esc(x.error) + '</p>') + '</details>'; }).join('');
        out.innerHTML = h; logLine('', 'Görev tamamlandı: ' + esc(r.taskState) + ' (' + r.workers.length + ' çalışan).');
        r.workers.forEach(function (x) { var wk = byId(x.workerId); if (wk) { wk.lastRunAt = new Date().toISOString(); wk.lastStatus = x.success ? 'ok' : 'fail'; wk.runs = (wk.runs || 0) + 1; wk.lastSummary = task.slice(0, 60); } });
      } catch (er) { out.innerHTML = '<p class="aeop-bad">' + esc(msg(er)) + '</p>'; logLine('f', msg(er)); }
      Object.keys(S.running || {}).forEach(function (k) { S.running[k] = false; });
      btn.disabled = false; var keep = out.innerHTML, ta = task; paint(); S.body.querySelector('#aeopOut').innerHTML = keep; S.body.querySelector('#aeopTask').value = ta;
    };
  }

  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin['Operasyon Ekibi'] = build; } else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
})(window, document);
