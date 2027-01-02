/* AETHRION Komuta Merkezi — giriş sonrası ana ekranın yeni tasarımı. Mevcut kısayol ve katalog korunur. */
(function (w, d) {
  'use strict';
  if (w.__aethrionHomeV7) return;
  w.__aethrionHomeV7 = true;
  var link = d.createElement('link'); link.rel = 'stylesheet'; link.href = './aethrion-home-v7.css?v=20261113-home2'; d.head.appendChild(link);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() { try { return w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current(); } catch (_) { return null; } }
  function name() {
    try { var u = user(); if (u && u.get) return u.get('name') || u.get('username_display') || String(u.get('email') || '').split('@')[0] || 'Üye'; } catch (_) {}
    return 'Üye';
  }
  function greet() { var h = new Date().getHours(); return h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; }
  function open(label) { if (typeof w.aethrionOpenFeature === 'function') w.aethrionOpenFeature(label); }
  var TILES = [
    ['✦', 'AETHRION AI', 'çoklu modelli sohbet, dosya ve web aramasıyla', '#00a28e', 'AETHRION AI', 'Eklentili'],
    ['🧠', 'JARVIS', 'Sesli asistan: "Aktif et" ile sürekli dinler', '#00a473', 'JARVIS', 'Sesli'],
    ['🖼️', 'Görsel Üretimi', 'Metinden görsel oluştur, projene kaydet', '#ee583d', 'Görsel Üretimi', ''],
    ['🧊', '3D Studio', 'Üç boyutlu model üret, GLB indir', '#33baad', '3D Studio', ''],
    ['🤝', 'AI Workforce', '74 uzman ajanla çok adımlı görev analizi', '#eea233', 'AETHRION AI Workforce', ''],
    ['🔌', 'JARVIS Eklentileri', 'E-posta, takvim, GitHub, Slack, Notion…', '#25b78c', 'JARVIS Eklentileri', ''],
    ['📁', 'Projelerim', 'Favori, arşiv, çöp kutusu ve geçmiş', '#009173', 'Projelerim', ''],
    ['🎛', 'AETHRION Stream Deck', 'Telefonunu tuş panosuna çevir', '#00a28e', 'AETHRION Stream Deck', 'Yeni'],
    ['📱', 'AETHRION Kumanda', 'Telefondan PC’ye QR ile bağlan, canlı ekranı izle', '#3b82f6', 'AETHRION Kumanda', 'Yeni'],
    ['🕵️', 'Doğrula & Kitaplık', 'İddiayı kaynaklarla doğrula, kitaplığı tara', '#a855f7', 'AETHRION Kumanda', 'Yeni'],
    ['🖥️', 'Masaüstü Ajanı', 'Bilgisayarını onayınla uzaktan yönet', '#ef4444', 'AETHRION Masaüstü', '']
  ];
  function featureList() { var a = w.__aethrionWorkspaceMenuFeatures; return Array.isArray(a) ? a : []; }
  function build() {
    var host = d.getElementById('aethrionExperienceWelcome');
    if (!host || !user()) return false;
    host.classList.add('aeh-v7');
    var el = d.getElementById('aeHomeV7');
    if (el) { var n = el.querySelector('[data-aeh-name]'); if (n) n.textContent = name(); return true; }
    el = d.createElement('section'); el.id = 'aeHomeV7'; el.setAttribute('aria-label', 'AETHRION komuta merkezi');
    el.innerHTML =
      '<div class="aeh-hero"><div class="aeh-eyebrow"><i></i>AETHRION · Komuta Merkezi</div>' +
      '<h1 class="aeh-hello">' + esc(greet()) + ', <em data-aeh-name>' + esc(name()) + '</em></h1>' +
      '<p class="aeh-sub">Yapay zekâ, üretim araçları, sesli asistan ve hesapların tek yerde. Ne yapmak istersin?</p>' +
      '<div class="aeh-search"><span class="ic" aria-hidden="true">⌕</span><input id="aehQ" type="text" autocomplete="off" placeholder="Bir özellik ara veya AI\'a sor… (örn. görsel, 3D, eklentiler)" aria-label="Özellik ara"><kbd>/</kbd><div class="aeh-sugg" id="aehSugg" role="listbox"></div></div>' +
      '<div class="aeh-meter"><div class="aeh-bar"><b><span>Günlük AI hakkın</span><span id="aehQuotaTxt">…</span></b><div class="aeh-track"><div class="aeh-fill" id="aehFill"></div></div></div><span class="aeh-pill" id="aehPlan">Hesap</span></div></div>' +
      '<div class="aeh-sec">Hızlı başlat</div><div class="aeh-grid" id="aehGrid"></div>' +
      '<div class="aeh-sec">Tüm özellikler <small id="aehAllCount"></small></div><div id="aehAll"></div>' +
      '<div class="aeh-two"><div class="aeh-card"><h3>📬 Günlük özet</h3><p id="aehBriefP">Takvim, e-posta ve dosyalarını tek bakışta gör. Önce bir eklenti bağla.</p><div id="aehBriefOut" class="aeh-out"></div><button class="aeh-btn" type="button" id="aehBrief">Özeti getir</button> <button class="aeh-btn sec" type="button" id="aehConn">Eklentileri yönet</button></div>' +
      '<div class="aeh-card"><h3>✨ Yenilikler</h3><ul><li><b>Aktif et:</b> JARVIS kapat diyene kadar dinler</li><li><b>Telefon QR:</b> telefonunu eşleştirip kumanda olarak kullan</li><li><b>@komutlar:</b> AI sohbetinde <code>@github repos</code>, <code>@özet</code></li><li><b>Masaüstü ajanı:</b> onayınla bilgisayarını yönet</li><li><b>Hafıza, şablonlar, görevler, mini uygulama, toplantı notları:</b> sol menüde “Kişisel Asistan”</li></ul></div></div>';
    host.insertBefore(el, host.firstChild);
    var grid = el.querySelector('#aehGrid');
    TILES.forEach(function (t) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'aeh-tile'; b.style.setProperty('--c', t[3]);
      b.innerHTML = (t[5] ? '<span class="aeh-tag">' + esc(t[5]) + '</span>' : '') + '<span class="aeh-ico" aria-hidden="true">' + t[0] + '</span><strong>' + esc(t[1]) + '</strong><span class="d">' + esc(t[2]) + '</span>';
      b.onclick = function () { open(t[4]); }; grid.appendChild(b);
    });
    /* Tüm özellikler: menüdeki bütün kayıtlar gruplanır; yeni eklenenler YENİ etiketi taşır. */
    var NEW_FEATURES = ['Hafıza ve Kişiselleştirme', 'Gizlilik Modu', 'Ajan Şablonları', 'Görevler ve Site İzleme', 'Bildirim ve Onay Merkezi', 'Mini Uygulama Üretici', 'Toplantı Notları', 'MCP Sunucuları', 'Plan ve Ödeme', 'Uygulamayı Yükle', 'Yönetim Politikası', 'Bilgi Bankası ve Belge Sohbeti', 'Paylaşımlarım', 'Ortak Çalışma Alanı', 'Sesli Not ve Planlar', 'Dil Koçu ve Çalışma Takibi', 'Takip Kuralları', 'E-posta Asistanı', 'Sunum Üretici', 'Hızlı Sor ve Eklenti', 'Davet ve Bonus Kredi'];
    function fillAll() {
      var list = featureList(), box = el.querySelector('#aehAll'); if (!box || !list.length) return false;
      var groups = {}, order = [];
      list.forEach(function (f) { var g = String(f[0] || 'DİĞER'); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(f); });
      box.innerHTML = order.map(function (g) {
        return '<div class="aeh-grp"><h4>' + esc(g) + '</h4><div class="aeh-chips">' + groups[g].map(function (f) {
          var isNew = NEW_FEATURES.indexOf(String(f[2])) !== -1;
          return '<button type="button" class="aeh-chip" data-f="' + esc(f[2]) + '" title="' + esc(f[3] || '') + '"><span aria-hidden="true">' + esc(f[1] || '◈') + '</span>' + esc(f[2]) + (isNew ? '<i class="aeh-new">YENİ</i>' : '') + '</button>';
        }).join('') + '</div></div>';
      }).join('');
      var cnt = el.querySelector('#aehAllCount'); if (cnt) cnt.textContent = '(' + list.length + ')';
      Array.prototype.forEach.call(box.querySelectorAll('[data-f]'), function (c) { c.onclick = function () { open(c.getAttribute('data-f')); }; });
      return true;
    }
    (function again(n) { if (!fillAll() || n < 3) { if (n < 12) w.setTimeout(function () { again(n + 1); }, 1500); } })(0);
    el.querySelector('#aehConn').onclick = function () { open('JARVIS Eklentileri'); };
    el.querySelector('#aehBrief').onclick = async function () {
      var out = el.querySelector('#aehBriefOut'), C = w.AethrionConnectors, parts = [], any = false;
      if (!C) { out.textContent = 'Eklentiler yükleniyor, birkaç saniye sonra dene.'; return; }
      out.textContent = 'Getiriliyor…';
      for (var q of [['gcal', '📅 Takvim'], ['gmail', '✉️ E-posta'], ['gdrive', '🗂️ Dosyalar']]) {
        if (!C.connected(q[0])) continue; any = true;
        try { parts.push('<b>' + q[1] + '</b>' + C.render(await C.run(q[0], 'list', {}))); } catch (e) { parts.push('<b>' + q[1] + '</b> ' + esc((e && e.message) || 'hata')); }
      }
      out.innerHTML = any ? parts.join('') : 'Henüz bağlı bir Google eklentisi yok. "Eklentileri yönet"e basıp bağla.';
      try { out.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { out.scrollIntoView(); }
    };
    /* arama / komut çubuğu */
    var input = el.querySelector('#aehQ'), sugg = el.querySelector('#aehSugg'), sel = -1, items = [];
    function paint() {
      var q = input.value.trim().toLocaleLowerCase('tr-TR'); sel = -1;
      if (!q) { sugg.classList.remove('on'); sugg.innerHTML = ''; items = []; return; }
      items = featureList().filter(function (f) { return String(f[2] || '').toLocaleLowerCase('tr-TR').indexOf(q) !== -1 || String(f[3] || '').toLocaleLowerCase('tr-TR').indexOf(q) !== -1; }).slice(0, 6);
      sugg.innerHTML = items.map(function (f, i) { return '<button type="button" data-i="' + i + '"><span>' + esc(f[1] || '◈') + '</span>' + esc(f[2]) + '<small>' + esc(f[0] || '') + '</small></button>'; }).join('') +
        '<button type="button" data-ask="1"><span>✦</span>AETHRION AI\'a sor: “' + esc(input.value.trim().slice(0, 60)) + '”<small>Enter</small></button>';
      sugg.classList.add('on');
    }
    function ask() {
      var t = input.value.trim(); if (!t) return;
      open('AETHRION AI');
      w.setTimeout(function () { var i = d.getElementById('vzInput'); if (i) { i.value = t; i.focus(); } }, 700);
    }
    input.addEventListener('input', paint);
    input.addEventListener('keydown', function (e) {
      var btns = sugg.querySelectorAll('button');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % Math.max(1, btns.length); btns.forEach(function (b, i) { b.classList.toggle('act', i === sel); }); }
      else if (e.key === 'Enter') { e.preventDefault(); if (sel >= 0 && btns[sel]) btns[sel].click(); else if (items[0]) open(items[0][2]); else ask(); }
      else if (e.key === 'Escape') { sugg.classList.remove('on'); }
    });
    sugg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-ask')) ask(); else open(items[+b.getAttribute('data-i')][2]); sugg.classList.remove('on'); input.value = ''; });
    d.addEventListener('keydown', function (e) { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((d.activeElement || {}).tagName || '') && !(d.activeElement && d.activeElement.isContentEditable) && d.getElementById('aeHomeV7') && d.getElementById('aeHomeV7').offsetParent) { e.preventDefault(); input.focus(); } });
    d.addEventListener('click', function (e) { if (!e.target.closest('.aeh-search')) sugg.classList.remove('on'); });
    quota(el);
    return true;
  }
  async function quota(el) {
    var txt = el.querySelector('#aehQuotaTxt'), fill = el.querySelector('#aehFill'), plan = el.querySelector('#aehPlan');
    try {
      var r = await w.Parse.Cloud.run('getAethrionAIQuota', {});
      var q = r && (r.quota || r), lim = Number(q.limit), used = Number(q.used), rem = q.remaining != null ? Number(q.remaining) : (isFinite(lim) && isFinite(used) ? lim - used : NaN);
      if (lim === -1 || q.unlimited) { txt.textContent = 'Sınırsız'; fill.style.width = '100%'; }
      else if (isFinite(lim) && isFinite(rem) && lim > 0) { txt.textContent = rem + ' / ' + lim + ' kaldı'; fill.style.width = Math.max(3, Math.min(100, Math.round((rem / lim) * 100))) + '%'; }
      else txt.textContent = 'Hesaplanamadı';
      if (q.plan) plan.textContent = String(q.plan).toLocaleUpperCase('tr-TR') + ' plan';
    } catch (_) { txt.textContent = 'Şu an alınamadı'; }
  }
  var n = 0, t = w.setInterval(function () { n++; build(); if (n > 160) w.clearInterval(t); }, 500);
  w.addEventListener('aethrion:authenticated', function () { w.setTimeout(build, 600); w.setTimeout(build, 2500); });
})(window, document);
