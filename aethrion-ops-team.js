/* AETHRION Operasyon Ekibi paneli: 72 çalışan + Operasyon Yönetmeni (yalnızca kurucu/admin).
   Site ziyaretçilerine açık "AI Workforce" (74 uzman) ayrıdır ve değişmez. Çalışanlar rapor/plan/taslak üretir; dış işlemi insan onayı olmadan yapmaz. */
(function (w, d) {
  'use strict';
  var P = null, CSS_ID = 'aeopCss';
  function css() {
    if (d.getElementById(CSS_ID)) return; var s = d.createElement('style'); s.id = CSS_ID;
    s.textContent = '.aeop{display:grid;gap:16px;color:#c3d2ea}.aeop h3{margin:0 0 6px;color:#f4f8ff;font-size:17px}.aeop p{margin:0;color:#9fb1ca}'
      + '.aeop-card{background:#0d182d;border:1px solid #1c2d4a;border-radius:16px;padding:16px 18px;display:grid;gap:12px}'
      + '.aeop-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.aeop-stat{background:#0b1424;border:1px solid #1c2d4a;border-radius:12px;padding:12px}.aeop-stat b{display:block;font-size:24px;color:#75ddff}.aeop-stat small{color:#9fb1ca}'
      + '.aeop textarea,.aeop input[type=search]{width:100%;box-sizing:border-box;background:#07101f;color:#e8f1ff;border:1px solid #27405f;border-radius:12px;padding:12px;font:15px Inter,system-ui,sans-serif}.aeop textarea{min-height:96px;resize:vertical}'
      + '.aeop-btn{border:1px solid #27405f;background:#102039;color:#e8f1ff;border-radius:11px;padding:10px 16px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer}.aeop-btn.pri{background:linear-gradient(135deg,#2c64d8,#3d86ff);border:0;color:#fff}.aeop-btn:disabled{opacity:.55;cursor:wait}'
      + '.aeop-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.aeop-grp{font:800 11px Inter,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#75ddff;margin-top:6px}'
      + '.aeop-chips{display:flex;flex-wrap:wrap;gap:8px}.aeop-chip{border:1px solid #27405f;background:#0b1424;color:#cfe0fb;border-radius:999px;padding:7px 12px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}.aeop-chip.on{background:#12306a;border-color:#4d94ff;color:#fff}'
      + '.aeop-tbl{width:100%;border-collapse:collapse;font-size:13px}.aeop-tbl td,.aeop-tbl th{padding:7px 8px;border-bottom:1px solid #1c2d4a;text-align:left;color:#b4c4dd}.aeop-ok{color:#3fd6a0}.aeop-bad{color:#ff7a8a}.aeop-slow{color:#f0b955}'
      + '.aeop-out{white-space:pre-wrap;line-height:1.65;background:#0b1424;border:1px solid #1c2d4a;border-radius:12px;padding:12px 14px;color:#d6e4fb;font-size:14px}'
      + '.aeop details{background:#0b1424;border:1px solid #1c2d4a;border-radius:12px;padding:10px 14px}.aeop summary{cursor:pointer;font-weight:700;color:#e8f1ff}'
      + '.aeop-note{font-size:12px;color:#7f91ad}'
      + '#aePanelStage .aeop table,#aePanelStage .aeop tr,#aePanelStage .aeop td,#aePanelStage .aeop th,#aePanelStage .aeop tbody{background:transparent!important;color:#b4c4dd!important;box-shadow:none!important}#aePanelStage .aeop th{color:#dce8fb!important}#aePanelStage .aeop .aeop-card,#aePanelStage .aeop details{background:#0d182d!important}#aePanelStage .aeop details{background:#0b1424!important}#aePanelStage .aeop h3{color:#f4f8ff!important}#aePanelStage .aeop .aeop-ok{color:#3fd6a0!important}#aePanelStage .aeop .aeop-bad{color:#ff7a8a!important}#aePanelStage .aeop .aeop-slow{color:#f0b955!important}';
    d.head.appendChild(s);
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function msg(e) { return String((e && (e.message || e.error)) || e || 'Hata').slice(0, 220); }
  function user() { try { return w.Parse.User.current(); } catch (_) { return null; } }
  function allowed() { var u = user(), r = u && String(u.get('role') || '').toLowerCase(); return r === 'founder' || r === 'admin'; }
  function build(label) {
    css(); var st = P.stage();
    P.setHead(st, label, '72 uzman çalışan + Operasyon Yönetmeni: site hatası, sunucu, güvenlik, mail, muhasebe ve daha fazlası', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    if (!allowed()) { body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Yalnızca kurucu ve admin</h3><p>Operasyon ekibi siteyi yönetmek için tasarlandı; bu hesabın yetkisi yok. Ziyaretçilere açık uzmanlar için <b>AETHRION AI Workforce</b> panelini kullan.</p></div></div>'; return true; }
    body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Ekip yükleniyor…</h3></div></div>';
    w.Parse.Cloud.run('aethrionOpsCatalog').then(function (cat) {
      if (!cat || !cat.success) throw new Error('Katalog alınamadı.');
      paint(body, cat);
    }).catch(function (e) {
      body.innerHTML = '<div class="aeop"><div class="aeop-card"><h3>Operasyon ekibi açılamadı</h3><p>' + esc(msg(e)) + '</p><p class="aeop-note">Back4App\'e güncel <code>back4app/main.js</code> dosyasını yüklediğinden emin ol (aethrionOpsCatalog fonksiyonu yeni).</p></div></div>';
    });
    return true;
  }
  function paint(body, cat) {
    var sel = [], depts = {};
    cat.workers.forEach(function (x) { (depts[x.department] = depts[x.department] || []).push(x); });
    body.innerHTML = '<div class="aeop">'
      + '<div class="aeop-stats"><div class="aeop-stat"><b>' + cat.workerCount + '</b><small>uzman çalışan</small></div><div class="aeop-stat"><b>' + cat.departments.length + '</b><small>bölüm</small></div><div class="aeop-stat"><b>1</b><small>' + esc(cat.director.name) + '</small></div><div class="aeop-stat"><b>0</b><small>izinsiz dış işlem</small></div></div>'
      + '<div class="aeop-card"><h3>Sistem sağlığı (gerçek ölçüm)</h3><p>Sayfa erişimi, yanıt süresi, güvenlik başlıkları ve Back4App kayıt sayıları sunucudan salt-okunur ölçülür.</p><div class="aeop-row"><button class="aeop-btn pri" id="aeopHealth">Sağlığı denetle</button></div><div id="aeopHealthOut"></div></div>'
      + '<div class="aeop-card"><h3>Görev ver</h3><p>Görevi yaz; Yönetmen uygun bölümleri seçsin ya da aşağıdan en fazla 6 çalışanı kendin seç. Yönetmen sonunda raporları birleştirip öncelikli eylem listesi çıkarır.</p>'
      + '<textarea id="aeopTask" maxlength="4000" placeholder="Örn: Sitede son günlerde yavaşlama ve hata var mı? Güvenlik ve altyapı açısından neye bakmalıyım?" aria-label="Görev"></textarea>'
      + '<div class="aeop-row"><button class="aeop-btn pri" id="aeopRun">Yönetmene ver</button><span class="aeop-note" id="aeopSel">Seçim yok: Yönetmen belirler.</span></div><div id="aeopOut"></div></div>'
      + '<div class="aeop-card"><h3>Çalışanlar</h3><input type="search" id="aeopQ" placeholder="Çalışan ara…" aria-label="Çalışan ara"><div id="aeopWorkers"></div></div>'
      + '<p class="aeop-note">Çalışanlar rapor, plan ve taslak üretir; mail göndermek, depoyu değiştirmek gibi eylemler için JARVIS / AETHRION AI bağlantıları kullanılır ve her yazma eylemi onayınla yapılır.</p></div>';
    function chips() {
      var q = (body.querySelector('#aeopQ').value || '').toLocaleLowerCase('tr-TR'), h = '';
      Object.keys(depts).forEach(function (dn) {
        var l = depts[dn].filter(function (x) { return !q || (x.name + ' ' + x.mission + ' ' + dn).toLocaleLowerCase('tr-TR').indexOf(q) !== -1; });
        if (!l.length) return;
        h += '<div class="aeop-grp">' + esc(dn) + '</div><div class="aeop-chips">' + l.map(function (x) { return '<button type="button" class="aeop-chip' + (sel.indexOf(x.id) !== -1 ? ' on' : '') + '" data-id="' + esc(x.id) + '" title="' + esc(x.mission) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>';
      });
      body.querySelector('#aeopWorkers').innerHTML = h || '<p>Eşleşen çalışan yok.</p>';
      body.querySelector('#aeopSel').textContent = sel.length ? sel.length + ' çalışan seçildi.' : 'Seçim yok: Yönetmen belirler.';
    }
    chips();
    body.querySelector('#aeopQ').oninput = chips;
    body.querySelector('#aeopWorkers').onclick = function (e) {
      var b = e.target.closest('.aeop-chip'); if (!b) return; var id = b.getAttribute('data-id'), i = sel.indexOf(id);
      if (i !== -1) sel.splice(i, 1); else if (sel.length < cat.maxWorkersPerTask) sel.push(id); else { P.note('En fazla ' + cat.maxWorkersPerTask + ' çalışan seçilebilir.', 'warning'); return; }
      chips();
    };
    body.querySelector('#aeopHealth').onclick = async function (e) {
      var btn = e.currentTarget, out = body.querySelector('#aeopHealthOut'); btn.disabled = true; out.innerHTML = '<p>Ölçülüyor…</p>';
      try {
        var r = await w.Parse.Cloud.run('aethrionOpsHealth'); if (!r || !r.success) throw new Error((r && r.error) || 'Ölçüm yapılamadı.');
        var h = r.health, sm = h.summary;
        out.innerHTML = '<p><b class="' + (sm.state === 'sağlıklı' ? 'aeop-ok' : 'aeop-bad') + '">Genel durum: ' + esc(sm.state) + '</b> · ' + sm.total + ' sayfa, ' + sm.down + ' erişilemeyen, ' + sm.slow + ' yavaş</p>'
          + '<table class="aeop-tbl"><tr><th>Sayfa</th><th>Durum</th><th>Süre</th><th>CSP</th><th>HSTS</th></tr>' + h.pages.map(function (p) { var ok = p.status >= 200 && p.status < 400; return '<tr><td>' + esc(p.page) + '</td><td class="' + (ok ? 'aeop-ok' : 'aeop-bad') + '">' + (p.status || 'hata') + '</td><td class="' + (p.ms > 3000 ? 'aeop-slow' : '') + '">' + p.ms + ' ms</td><td>' + (p.csp ? '✓' : '—') + '</td><td>' + (p.hsts ? '✓' : '—') + '</td></tr>'; }).join('') + '</table>'
          + '<p class="aeop-note">Kayıt sayıları: ' + Object.keys(h.counts).map(function (k) { return esc(k) + ' ' + (h.counts[k] == null ? '?' : h.counts[k]); }).join(' · ') + ' · ' + esc(new Date(h.checkedAt).toLocaleString('tr-TR')) + '</p>';
      } catch (er) { out.innerHTML = '<p class="aeop-bad">' + esc(msg(er)) + '</p>'; }
      btn.disabled = false;
    };
    body.querySelector('#aeopRun').onclick = async function (e) {
      var btn = e.currentTarget, task = body.querySelector('#aeopTask').value.trim(), out = body.querySelector('#aeopOut');
      if (!task) { P.note('Önce görevi yaz.', 'warning'); return; }
      btn.disabled = true; out.innerHTML = '<p>Yönetmen görevi dağıtıyor, çalışanlar raporluyor… (30–90 sn sürebilir)</p>';
      try {
        var r = await w.Parse.Cloud.run('aethrionOpsRun', { task: task, workerIds: sel.slice() });
        var h = '<p class="aeop-note">' + esc(r.directorPlan || '') + ' · Durum: ' + esc(r.taskState) + '</p>';
        if (r.brief) h += '<h3>Yönetmen özeti</h3><div class="aeop-out">' + esc(r.brief) + '</div>';
        h += '<h3>Çalışan raporları</h3>' + r.workers.map(function (x) { return '<details' + (x.success && r.workers.length === 1 ? ' open' : '') + '><summary>' + esc(x.workerName) + ' <small style="color:#7f91ad">· ' + esc(x.department) + (x.success ? '' : ' · yanıt alınamadı') + '</small></summary><div class="aeop-out" style="margin-top:8px">' + esc(x.success ? x.reply : x.error) + '</div></details>'; }).join('');
        out.innerHTML = h;
      } catch (er) { out.innerHTML = '<p class="aeop-bad">' + esc(msg(er)) + '</p>'; }
      btn.disabled = false;
    };
  }
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin['Operasyon Ekibi'] = build; } else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250); })(0);
})(window, document);
