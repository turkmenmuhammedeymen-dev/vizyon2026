/* AETHRION Stream Deck — telefonu, laptopu veya masaüstünü bilgisayarın için tuş panosuna çevirir.
 * Tuşlar (profiller, çoklu eylem, özel simge/renk), widget'lar (saat, hava, sistem, ses/medya, canlı ekran, not),
 * düzen hesabına kaydolur ve tüm cihazlarda aynı gelir. Komutlar mevcut cihaz kanalından PC'deki AETHRION ajanına gider;
 * ajan yalnızca izinli komutları çalıştırır (tehlikeli olanlar PC'de onay ister). Kabuk komutu bu panodan GÖNDERİLEMEZ. */
(function (w, d) {
  'use strict';
  if (w.AethrionDeck) return;
  var LS_LAYOUT = 'aethrion_deck_layout_v1', LS_NOTES = 'aethrion_deck_notes_v1', LS_GEO = 'aethrion_deck_geo_v1';
  var APPS = ['hesap makinesi', 'not defteri', 'dosya gezgini'];
  var MEDIA = { vol_up: ['🔊', 'Sesi artır'], vol_down: ['🔉', 'Sesi azalt'], mute: ['🔇', 'Sessize al'], play_pause: ['⏯', 'Oynat/duraklat'], next: ['⏭', 'Sonraki'], prev: ['⏮', 'Önceki'] };
  var POWER = { kilitle: 'Ekranı kilitle', uyku: 'Uykuya al', hazirda: 'Hazırda beklet', kapat: 'Bilgisayarı kapat', yeniden: 'Yeniden başlat', iptal: 'Kapatmayı iptal et' };
  var TYPES = { url: 'Site aç', app: 'Uygulama aç', key: 'Tuş kombinasyonu', type: 'Metin yaz', media: 'Ses / medya', power: 'Güç', shot: 'Ekran görüntüsü', wake: 'PC’yi uyandır', ai: 'Yapay zekâ görevi', wait: 'Bekle (ms)' };
  var WIDGETS = { clock: '🕒 Saat', weather: '⛅ Hava durumu', system: '📊 Sistem', volume: '🔊 Ses ve medya', live: '🖥 Canlı ekran', notes: '📝 Not' };
  var COLORS = ['#1fe0a1', '#ff5d73', '#ffb02e', '#4cc9f0', '#7c5cff', '#ff7bd5', '#3ddc84', '#f97316', '#94a3b8'];
  var WCODE = { 0: ['☀️', 'Açık'], 1: ['🌤', 'Az bulutlu'], 2: ['⛅', 'Parçalı bulutlu'], 3: ['☁️', 'Kapalı'], 45: ['🌫', 'Sisli'], 48: ['🌫', 'Sisli'], 51: ['🌦', 'Çiseleme'], 61: ['🌧', 'Yağmurlu'], 63: ['🌧', 'Yağmurlu'], 65: ['🌧', 'Şiddetli yağmur'], 71: ['🌨', 'Karlı'], 73: ['🌨', 'Karlı'], 75: ['❄️', 'Yoğun kar'], 80: ['🌦', 'Sağanak'], 95: ['⛈', 'Gök gürültülü'] };

  function esc(s) { return String(s == null ? '' : s); }
  function clip(s, n) { return esc(s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n); }
  function el(tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(text, cls, fn, label) { var b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); if (fn) b.onclick = fn; return b; }

  /* ---------- eylem doğrulama ve komuta çevirme (saf; sunucudaki sanitizeDeck ile aynı kurallar) ---------- */
  var ACT = {
    url: function (v) { return /^https?:\/\/[^\s<>"'`]{3,300}$/i.test(v) ? v : ''; },
    app: function (v) { return APPS.indexOf(v) !== -1 ? v : ''; },
    key: function (v) { return /^[a-z0-9+]{1,40}$/.test(v) ? v : ''; },
    type: function (v) { return v.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200); },
    media: function (v) { return MEDIA[v] ? v : ''; },
    power: function (v) { return POWER[v] ? v : ''; },
    shot: function () { return '-'; }, wake: function () { return '-'; },
    ai: function (v) { return v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300); },
    wait: function (v) { var n = Math.round(Number(v)); return n >= 100 && n <= 5000 ? String(n) : ''; }
  };
  function sanitize(raw) {
    var l = raw && typeof raw === 'object' ? raw : {}, seen = {};
    var profiles = (Array.isArray(l.profiles) ? l.profiles : []).slice(0, 12).map(function (p, pi) {
      if (!p || typeof p !== 'object') return null;
      var cols = Math.max(2, Math.min(6, Math.round(Number(p.cols)) || 4)), rows = Math.max(1, Math.min(6, Math.round(Number(p.rows)) || 3));
      var pid = /^[a-z0-9_-]{1,24}$/i.test(String(p.id || '')) ? String(p.id) : 'p' + (pi + 1); while (seen[pid]) pid += 'x'; seen[pid] = 1;
      var keys = (Array.isArray(p.keys) ? p.keys : []).slice(0, cols * rows).map(function (k, ki) {
        if (!k || typeof k !== 'object') return null;
        var actions = (Array.isArray(k.actions) ? k.actions : []).slice(0, 8).map(function (a) {
          var t = a && ACT[a.t] ? a.t : null; if (!t) return null;
          var v = ACT[t](esc(a.v).trim()); return v === '' ? null : { t: t, v: v };
        }).filter(Boolean);
        return { id: /^[a-z0-9_-]{1,24}$/i.test(String(k.id || '')) ? String(k.id) : 'k' + (ki + 1), label: clip(k.label, 24), icon: clip(k.icon, 8), color: /^#[0-9a-f]{6}$/i.test(esc(k.color)) ? esc(k.color).toLowerCase() : '#1fe0a1', actions: actions };
      }).filter(Boolean);
      return { id: pid, name: clip(p.name, 24) || 'Profil ' + (pi + 1), icon: clip(p.icon, 8), cols: cols, rows: rows, keys: keys };
    }).filter(Boolean);
    if (!profiles.length) return null;
    var widgets = (Array.isArray(l.widgets) ? l.widgets : []).filter(function (x, i, a) { return WIDGETS[x] && a.indexOf(x) === i; });
    return { v: 1, active: profiles.some(function (p) { return p.id === l.active; }) ? l.active : profiles[0].id, widgets: widgets, profiles: profiles };
  }
  /* Eylem → ajan komutu. Kabuk komutu ('cmd') üretilmez. */
  function actionToCmd(a) {
    if (!a || !ACT[a.t]) return null;
    switch (a.t) {
      case 'url': return { kind: 'cmd', text: 'ac ' + a.v, label: 'Aç: ' + a.v.replace(/^https?:\/\//, '').slice(0, 40), risk: 'low' };
      case 'app': return { kind: 'cmd', text: 'uygulama ' + a.v, label: a.v + ' aç', risk: 'low' };
      case 'key': return { kind: 'cmd', text: 'tus ' + a.v, label: 'Tuş: ' + a.v, risk: 'mid' };
      case 'type': return { kind: 'cmd', text: 'yaz ' + a.v, label: 'Yaz', risk: 'mid' };
      case 'media': return { kind: 'cmd', text: 'medya ' + a.v, label: MEDIA[a.v][1], risk: 'low' };
      case 'power': return { kind: 'cmd', text: 'guc ' + a.v, label: POWER[a.v], risk: (a.v === 'kapat' || a.v === 'yeniden') ? 'high' : a.v === 'iptal' ? 'low' : 'mid' };
      case 'shot': return { kind: 'cmd', text: 'ekran', label: 'Ekran görüntüsü', risk: 'low' };
      case 'ai': return { kind: 'goal', text: a.v, label: 'Yapay zekâ görevi', risk: 'mid' };
      case 'wake': return { special: 'wake', label: 'PC’yi uyandır', risk: 'low' };
      case 'wait': return { special: 'wait', ms: Number(a.v), label: 'Bekle', risk: 'low' };
    }
    return null;
  }
  /* iki rengi karıştırır (color-mix desteklemeyen eski tarayıcılar için) */
  function mix(a, b, t) {
    var pa = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(a) || [0, '1f', 'e0', 'a1'], pb = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(b), out = '#';
    for (var i = 1; i <= 3; i++) { var v = Math.round(parseInt(pa[i], 16) * (1 - t) + parseInt(pb[i], 16) * t); out += (v < 16 ? '0' : '') + v.toString(16); }
    return out;
  }
  function mkKey(label, icon, color, actions) { return { id: 'k' + Math.random().toString(36).slice(2, 8), label: label, icon: icon, color: color, actions: actions }; }
  function defaultLayout() {
    var U = function (v) { return { t: 'url', v: v }; }, K = function (v) { return { t: 'key', v: v }; }, M = function (v) { return { t: 'media', v: v }; }, P = function (v) { return { t: 'power', v: v }; };
    return sanitize({
      v: 1, active: 'genel', widgets: ['clock', 'volume', 'system', 'weather'], profiles: [
        { id: 'genel', name: 'Genel', icon: '🏠', cols: 4, rows: 3, keys: [
          mkKey('YouTube', '▶️', '#ff5d73', [U('https://www.youtube.com/')]), mkKey('Google', '🔎', '#4cc9f0', [U('https://www.google.com/')]), mkKey('Gmail', '✉️', '#ffb02e', [U('https://mail.google.com/')]), mkKey('WhatsApp', '💬', '#3ddc84', [U('https://web.whatsapp.com/')]),
          mkKey('Hesap mak.', '🧮', '#7c5cff', [{ t: 'app', v: 'hesap makinesi' }]), mkKey('Not defteri', '📝', '#94a3b8', [{ t: 'app', v: 'not defteri' }]), mkKey('Ekran al', '📸', '#ff7bd5', [{ t: 'shot', v: '-' }]), mkKey('Kilitle', '🔒', '#f97316', [P('kilitle')]),
          mkKey('Kopyala', '📋', '#1fe0a1', [K('ctrl+c')]), mkKey('Yapıştır', '📥', '#1fe0a1', [K('ctrl+v')]), mkKey('Geri al', '↩️', '#4cc9f0', [K('ctrl+z')]), mkKey('Pencere', '🪟', '#7c5cff', [K('alt+tab')])] },
        { id: 'medya', name: 'Medya', icon: '🎵', cols: 4, rows: 2, keys: [
          mkKey('Ses −', '🔉', '#4cc9f0', [M('vol_down')]), mkKey('Sessiz', '🔇', '#ff5d73', [M('mute')]), mkKey('Ses +', '🔊', '#3ddc84', [M('vol_up')]), mkKey('Oynat', '⏯', '#1fe0a1', [M('play_pause')]),
          mkKey('Önceki', '⏮', '#7c5cff', [M('prev')]), mkKey('Sonraki', '⏭', '#7c5cff', [M('next')]), mkKey('Spotify', '🎧', '#3ddc84', [U('https://open.spotify.com/')]), mkKey('YT Music', '🎶', '#ff5d73', [U('https://music.youtube.com/')])] },
        { id: 'tarayici', name: 'Tarayıcı', icon: '🌐', cols: 4, rows: 2, keys: [
          mkKey('Yeni sekme', '➕', '#1fe0a1', [K('ctrl+t')]), mkKey('Sekmeyi kapat', '✖️', '#ff5d73', [K('ctrl+w')]), mkKey('Yenile', '🔄', '#4cc9f0', [K('f5')]), mkKey('Tam ekran', '⛶', '#7c5cff', [K('f11')]),
          mkKey('Geri', '◀️', '#94a3b8', [K('alt+left')]), mkKey('İleri', '▶️', '#94a3b8', [K('alt+right')]), mkKey('Adres', '🔗', '#ffb02e', [K('ctrl+l')]), mkKey('Yakınlaştır', '🔍', '#3ddc84', [K('ctrl+plus')])] },
        { id: 'guc', name: 'Güç', icon: '⏻', cols: 3, rows: 2, keys: [
          mkKey('Kilitle', '🔒', '#f97316', [P('kilitle')]), mkKey('Uyku', '🌙', '#7c5cff', [P('uyku')]), mkKey('Hazırda', '❄️', '#4cc9f0', [P('hazirda')]),
          mkKey('Kapat', '⏻', '#ff5d73', [P('kapat')]), mkKey('Yeniden başlat', '🔁', '#ffb02e', [P('yeniden')]), mkKey('İptal', '🛑', '#94a3b8', [P('iptal')])] }] });
  }
  function parseStats(text) {
    var m = String(text || '').match(/^SISTEM (\{.*\})$/); if (!m) return null;
    try { var o = JSON.parse(m[1]), pct = function (x) { return typeof x === 'number' && x >= 0 && x <= 100 ? Math.round(x) : null; }; return { cpu: pct(o.cpu), ram: pct(o.ram), batt: pct(o.batt), charging: o.charging === true }; } catch (_) { return null; }
  }

  /* ---------- saklama ---------- */
  function loadLocal() { try { return sanitize(JSON.parse(w.localStorage.getItem(LS_LAYOUT) || 'null')); } catch (_) { return null; } }
  function saveLocal(l) { try { w.localStorage.setItem(LS_LAYOUT, JSON.stringify(l)); } catch (_) {} }

  /* ---------- arayüz ---------- */
  function mount(host, api) {
    var layout = loadLocal() || defaultLayout(), editing = false, saveT = null, statusEl, keyboardBound = false, destroyed = false, timers = [];
    var dragFrom = -1, sysAuto = null, liveTimer = null, clockTimer = null, wakeLock = null;
    function prof() { return layout.profiles.filter(function (p) { return p.id === layout.active; })[0] || layout.profiles[0]; }
    function status(t, bad) { if (statusEl) { statusEl.textContent = t; statusEl.className = 'dk-status' + (bad ? ' bad' : ''); } }
    function persist() {
      layout = sanitize(layout) || defaultLayout(); saveLocal(layout);
      w.clearTimeout(saveT); saveT = w.setTimeout(function () { api.run('aethrionDeckSave', { layout: layout }).then(function () { status('Düzen hesabına kaydedildi ✓'); }, function (e) { status('Düzen yalnızca bu cihazda kaydedildi: ' + ((e && e.message) || 'sunucuya ulaşılamadı'), true); }); }, 1200);
    }
    function vibrate() { try { w.navigator.vibrate && w.navigator.vibrate(14); } catch (_) {} }
    function sleep(ms) { return new Promise(function (ok) { w.setTimeout(ok, ms); }); }

    /* eylemleri sırayla çalıştır */
    function press(key, tile) {
      if (!key.actions.length) { status('Bu tuşa henüz eylem eklenmemiş. «Düzenle» ile ekle.', true); return Promise.resolve(); }
      if (tile) { tile.classList.add('on'); w.setTimeout(function () { tile.classList.remove('on'); }, 160); }
      vibrate();
      var cmds = key.actions.map(actionToCmd).filter(Boolean);
      var risky = cmds.filter(function (c) { return c.risk === 'high'; })[0];
      if (risky && !w.confirm('«' + (key.label || risky.label) + '» — ' + risky.label + '\n\nGerçekten gönderilsin mi? (Bilgisayarda ayrıca onay istenir.)')) { status('İptal edildi.'); return Promise.resolve(); }
      var chain = Promise.resolve();
      cmds.forEach(function (c) {
        chain = chain.then(function () {
          if (c.special === 'wait') return sleep(c.ms);
          if (c.special === 'wake') return api.wake();
          return api.sendCmd(c.kind, c.text, c.label);
        });
      });
      return chain.then(function () { status('✓ ' + (key.label || cmds[0].label)); }, function (e) { status('Gönderilemedi: ' + ((e && e.message) || 'hata'), true); });
    }

    /* ---- ızgara ---- */
    function renderGrid() {
      var p = prof(), grid = host.querySelector('.dk-grid'); grid.textContent = '';
      grid.style.setProperty('--cols', p.cols);
      var total = p.cols * p.rows;
      for (var i = 0; i < total; i++) {
        (function (i) {
          var k = p.keys[i];
          if (!k) { if (!editing) { grid.appendChild(el('div', 'dk-empty')); return; } var add = btn('＋', 'dk-key dk-add', function () { editKey(null); }, 'Tuş ekle'); grid.appendChild(add); return; }
          var t = btn('', 'dk-key', null, (k.label || 'Tuş') + (editing ? ' — düzenle' : ''));
          t.style.setProperty('--k1', mix(k.color, '#ffffff', 0.08)); t.style.setProperty('--k2', mix(k.color, '#000000', 0.5)); t.dataset.i = String(i);
          var ic = el('span', 'dk-ic', k.icon || '▣'), lb = el('span', 'dk-lb', k.label); t.appendChild(ic); t.appendChild(lb);
          if (i < 10 && !editing) t.appendChild(el('span', 'dk-hk', String((i + 1) % 10)));
          t.onclick = function () { if (editing) editKey(i); else press(k, t); };
          if (editing) {
            t.draggable = true;
            t.ondragstart = function (e) { dragFrom = i; try { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; } catch (_) {} };
            t.ondragover = function (e) { e.preventDefault(); };
            t.ondrop = function (e) { e.preventDefault(); if (dragFrom < 0 || dragFrom === i) return; var m = p.keys.splice(dragFrom, 1)[0]; p.keys.splice(i, 0, m); dragFrom = -1; persist(); renderGrid(); };
          }
          grid.appendChild(t);
        })(i);
      }
      host.querySelector('.dk').classList.toggle('editing', editing);
    }
    function renderTabs() {
      var tabs = host.querySelector('.dk-tabs'); tabs.textContent = '';
      layout.profiles.forEach(function (p) {
        var b = btn((p.icon ? p.icon + ' ' : '') + p.name, 'dk-tab' + (p.id === layout.active ? ' act' : ''), function () { layout.active = p.id; saveLocal(layout); renderTabs(); renderGrid(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', p.id === layout.active ? 'true' : 'false'); tabs.appendChild(b);
      });
      if (editing && layout.profiles.length < 12) tabs.appendChild(btn('＋ Profil', 'dk-tab', function () { profileDialog(null); }));
    }

    /* ---- diyaloglar ---- */
    function modal(title, build) {
      var back = el('div', 'dk-modal'), box = el('div', 'dk-box'); back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-label', title);
      box.appendChild(el('h3', '', title)); back.appendChild(box); var close = function () { back.remove(); }; build(box, close);
      back.onclick = function (e) { if (e.target === back) close(); }; back.onkeydown = function (e) { if (e.key === 'Escape') close(); };
      host.appendChild(back); var f = box.querySelector('input,select,textarea,button'); if (f) f.focus(); return close;
    }
    function field(box, label, node) { var l = el('label', 'dk-f'); l.appendChild(el('span', '', label)); l.appendChild(node); box.appendChild(l); return node; }
    function editKey(i) {
      var p = prof(), isNew = i == null, k = isNew ? { id: 'k' + Math.random().toString(36).slice(2, 8), label: '', icon: '⚡', color: COLORS[0], actions: [] } : JSON.parse(JSON.stringify(p.keys[i]));
      modal(isNew ? 'Yeni tuş' : 'Tuşu düzenle', function (box, close) {
        var lab = field(box, 'Ad', el('input')); lab.maxLength = 24; lab.value = k.label;
        var ico = field(box, 'Simge (emoji)', el('input')); ico.maxLength = 8; ico.value = k.icon;
        var cw = el('div', 'dk-colors'); COLORS.forEach(function (c) { var b = btn('', 'dk-sw' + (c === k.color ? ' act' : ''), function () { k.color = c; cw.querySelectorAll('.dk-sw').forEach(function (x) { x.classList.remove('act'); }); b.classList.add('act'); }, 'Renk ' + c); b.style.background = c; cw.appendChild(b); });
        field(box, 'Renk', cw);
        var list = el('div', 'dk-acts'); box.appendChild(el('h4', '', 'Eylemler (sırayla çalışır)')); box.appendChild(list);
        function drawActs() {
          list.textContent = '';
          k.actions.forEach(function (a, ai) {
            var row = el('div', 'dk-act'), ty = el('select'), val;
            Object.keys(TYPES).forEach(function (t) { var o = el('option', '', TYPES[t]); o.value = t; if (t === a.t) o.selected = true; ty.appendChild(o); });
            if (a.t === 'media') { val = el('select'); Object.keys(MEDIA).forEach(function (m) { var o = el('option', '', MEDIA[m][0] + ' ' + MEDIA[m][1]); o.value = m; if (m === a.v) o.selected = true; val.appendChild(o); }); }
            else if (a.t === 'power') { val = el('select'); Object.keys(POWER).forEach(function (m) { var o = el('option', '', POWER[m]); o.value = m; if (m === a.v) o.selected = true; val.appendChild(o); }); }
            else if (a.t === 'app') { val = el('select'); APPS.forEach(function (m) { var o = el('option', '', m); o.value = m; if (m === a.v) o.selected = true; val.appendChild(o); }); }
            else if (a.t === 'shot' || a.t === 'wake') { val = el('span', 'mut', '—'); }
            else { val = el('input'); val.value = a.v === '-' ? '' : a.v; val.placeholder = a.t === 'url' ? 'https://…' : a.t === 'key' ? 'ctrl+c' : a.t === 'wait' ? '500' : a.t === 'ai' ? 'Görev (ör. e-postaları özetle)' : 'Metin'; val.maxLength = a.t === 'ai' ? 300 : a.t === 'url' ? 300 : 200; }
            ty.onchange = function () { a.t = ty.value; a.v = a.t === 'media' ? 'vol_up' : a.t === 'power' ? 'kilitle' : a.t === 'app' ? APPS[0] : (a.t === 'shot' || a.t === 'wake') ? '-' : ''; drawActs(); };
            val.onchange = val.oninput = function () { if (val.value !== undefined) a.v = val.value; };
            var up = btn('↑', 's', function () { if (ai > 0) { k.actions.splice(ai - 1, 0, k.actions.splice(ai, 1)[0]); drawActs(); } }, 'Yukarı'), rm = btn('🗑', 's', function () { k.actions.splice(ai, 1); drawActs(); }, 'Eylemi sil');
            row.appendChild(ty); row.appendChild(val); row.appendChild(up); row.appendChild(rm); list.appendChild(row);
          });
          if (k.actions.length < 8) list.appendChild(btn('＋ Eylem ekle', 's', function () { k.actions.push({ t: 'url', v: '' }); drawActs(); }));
        }
        drawActs();
        var msg = el('p', 'dk-msg'); box.appendChild(msg);
        var row = el('div', 'dk-row');
        row.appendChild(btn('Kaydet', '', function () {
          k.label = lab.value; k.icon = ico.value;
          var bad = k.actions.filter(function (a) { return !ACT[a.t] || ACT[a.t](esc(a.v).trim()) === ''; });
          if (bad.length) { msg.textContent = 'Geçersiz eylem var: ' + (TYPES[bad[0].t] || bad[0].t) + ' için değeri kontrol et (site https://… ile başlamalı, tuş ctrl+c gibi olmalı).'; return; }
          if (isNew) p.keys.push(k); else p.keys[i] = k; persist(); close(); renderGrid();
        }));
        row.appendChild(btn('▶ Dene', 's', function () { k.label = lab.value; press(sanitize({ profiles: [{ cols: 2, rows: 1, keys: [k] }] }).profiles[0].keys[0] || k); }));
        if (!isNew) {
          row.appendChild(btn('◀', 's', function () { if (i > 0) { p.keys.splice(i - 1, 0, p.keys.splice(i, 1)[0]); persist(); close(); renderGrid(); } }, 'Sola taşı'));
          row.appendChild(btn('▶', 's', function () { if (i < p.keys.length - 1) { p.keys.splice(i + 1, 0, p.keys.splice(i, 1)[0]); persist(); close(); renderGrid(); } }, 'Sağa taşı'));
          row.appendChild(btn('Sil', 'r', function () { if (w.confirm('Bu tuş silinsin mi?')) { p.keys.splice(i, 1); persist(); close(); renderGrid(); } }));
        }
        box.appendChild(row);
      });
    }
    function profileDialog(existing) {
      var p = existing || { id: 'p' + Math.random().toString(36).slice(2, 7), name: '', icon: '⭐', cols: 4, rows: 3, keys: [] };
      modal(existing ? 'Profili düzenle' : 'Yeni profil', function (box, close) {
        var nm = field(box, 'Ad', el('input')); nm.maxLength = 24; nm.value = p.name; var ic = field(box, 'Simge (emoji)', el('input')); ic.maxLength = 8; ic.value = p.icon;
        var co = field(box, 'Sütun (2-6)', el('input')); co.type = 'number'; co.min = 2; co.max = 6; co.value = p.cols; var ro = field(box, 'Satır (1-6)', el('input')); ro.type = 'number'; ro.min = 1; ro.max = 6; ro.value = p.rows;
        var row = el('div', 'dk-row');
        row.appendChild(btn('Kaydet', '', function () { p.name = nm.value; p.icon = ic.value; p.cols = Number(co.value); p.rows = Number(ro.value); if (!existing) layout.profiles.push(p); layout.active = p.id; persist(); close(); renderTabs(); renderGrid(); }));
        if (existing) {
          row.appendChild(btn('Kopyala', 's', function () { var c = JSON.parse(JSON.stringify(p)); c.id = 'p' + Math.random().toString(36).slice(2, 7); c.name = (p.name + ' kopya').slice(0, 24); layout.profiles.push(c); layout.active = c.id; persist(); close(); renderTabs(); renderGrid(); }));
          if (layout.profiles.length > 1) row.appendChild(btn('Sil', 'r', function () { if (!w.confirm('«' + p.name + '» profili silinsin mi?')) return; layout.profiles = layout.profiles.filter(function (x) { return x.id !== p.id; }); layout.active = layout.profiles[0].id; persist(); close(); renderTabs(); renderGrid(); }));
        }
        box.appendChild(row);
      });
    }
    function settingsDialog() {
      modal('Ayarlar ve yedek', function (box, close) {
        box.appendChild(el('h4', '', 'Widget’lar'));
        Object.keys(WIDGETS).forEach(function (wk) { var l = el('label', 'dk-chk'), c = el('input'); c.type = 'checkbox'; c.checked = layout.widgets.indexOf(wk) !== -1; c.onchange = function () { layout.widgets = layout.widgets.filter(function (x) { return x !== wk; }); if (c.checked) layout.widgets.push(wk); persist(); renderWidgets(); }; l.appendChild(c); l.appendChild(el('span', '', ' ' + WIDGETS[wk])); box.appendChild(l); });
        box.appendChild(el('h4', '', 'Aktif profil'));
        box.appendChild(btn('✏️ Profili düzenle', 's', function () { close(); profileDialog(prof()); }));
        box.appendChild(el('h4', '', 'Yedek'));
        var row = el('div', 'dk-row');
        row.appendChild(btn('⬇ Dışa aktar', 's', function () { var b = new w.Blob([JSON.stringify(layout, null, 1)], { type: 'application/json' }), a = d.createElement('a'); a.href = w.URL.createObjectURL(b); a.download = 'aethrion-stream-deck.json'; a.click(); w.setTimeout(function () { w.URL.revokeObjectURL(a.href); }, 2000); }));
        var fi = el('input'); fi.type = 'file'; fi.accept = 'application/json,.json'; fi.style.display = 'none';
        fi.onchange = function () { var f = fi.files && fi.files[0]; if (!f) return; if (f.size > 120000) { status('Dosya çok büyük.', true); return; } var r = new w.FileReader(); r.onload = function () { try { var n = sanitize(JSON.parse(String(r.result))); if (!n) throw new Error('boş'); layout = n; persist(); close(); renderAll(); status('İçe aktarıldı ✓'); } catch (_) { status('Geçersiz düzen dosyası.', true); } }; r.readAsText(f); };
        row.appendChild(btn('⬆ İçe aktar', 's', function () { fi.click(); })); row.appendChild(fi);
        row.appendChild(btn('↺ Varsayılana dön', 'r', function () { if (w.confirm('Tüm tuşların varsayılana dönsün mü?')) { layout = defaultLayout(); persist(); close(); renderAll(); } }));
        box.appendChild(row);
        box.appendChild(el('p', 'dk-msg', 'Not: Kabuk (terminal) komutları bu panodan gönderilemez; tehlikeli eylemler PC’de ayrıca onay ister.'));
      });
    }

    /* ---- widget'lar ---- */
    function renderWidgets() {
      var side = host.querySelector('.dk-wid'); side.textContent = ''; stopTimers();
      layout.widgets.forEach(function (wk) { var box = el('section', 'dk-w dk-w-' + wk); side.appendChild(box); (WIDGET_FN[wk] || function () {})(box); });
      side.classList.toggle('hide', !layout.widgets.length);
    }
    function stopTimers() { if (sysAuto) { w.clearInterval(sysAuto); sysAuto = null; } if (liveTimer) { w.clearInterval(liveTimer); liveTimer = null; } if (clockTimer) { w.clearInterval(clockTimer); clockTimer = null; } }
    var WIDGET_FN = {
      clock: function (box) {
        var t = el('div', 'dk-clock'), dt = el('div', 'mut'); box.appendChild(t); box.appendChild(dt);
        function tick() { var n = new Date(); t.textContent = n.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); dt.textContent = n.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }); }
        tick(); clockTimer = w.setInterval(tick, 1000 * 15);
      },
      weather: function (box) {
        var out = el('div', 'dk-wx', 'Hava durumu için konum izni gerekir.'); box.appendChild(out);
        function show(lat, lon) {
          out.textContent = 'Yükleniyor…';
          w.fetch('https://api.open-meteo.com/v1/forecast?latitude=' + encodeURIComponent(lat.toFixed(2)) + '&longitude=' + encodeURIComponent(lon.toFixed(2)) + '&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
            var c = j && j.current; if (!c || typeof c.temperature_2m !== 'number') throw new Error('veri yok'); var wc = WCODE[c.weather_code] || ['🌡', '']; out.textContent = wc[0] + ' ' + Math.round(c.temperature_2m) + '°C ' + wc[1] + ' · rüzgâr ' + Math.round(c.wind_speed_10m) + ' km/s';
          }).catch(function (e) { out.textContent = 'Hava durumu alınamadı: ' + ((e && e.message) || 'hata'); });
        }
        var g = null; try { g = JSON.parse(w.localStorage.getItem(LS_GEO) || 'null'); } catch (_) {}
        if (g && typeof g.lat === 'number' && typeof g.lon === 'number') show(g.lat, g.lon);
        else { out.textContent = ''; box.appendChild(btn('📍 Konumumla göster', 's', function () { if (!w.navigator.geolocation) { out.textContent = 'Tarayıcı konum desteklemiyor.'; return; } w.navigator.geolocation.getCurrentPosition(function (p) { try { w.localStorage.setItem(LS_GEO, JSON.stringify({ lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 })); } catch (_) {} renderWidgets(); }, function () { out.textContent = 'Konum izni verilmedi.'; }, { timeout: 8000 }); })); }
      },
      system: function (box) {
        box.appendChild(el('h3', '', '📊 Sistem')); var g = el('div', 'dk-gauges'); box.appendChild(g); var msg = el('div', 'mut dk-sysmsg', 'Henüz ölçülmedi.'); box.appendChild(msg);
        function gauge(name, v, extra) { var c = el('div', 'dk-g'); c.style.setProperty('--p', v == null ? 0 : v); c.appendChild(el('b', '', v == null ? '—' : v + '%')); c.appendChild(el('small', '', name + (extra || ''))); return c; }
        function draw(s) { g.textContent = ''; g.appendChild(gauge('CPU', s.cpu)); g.appendChild(gauge('Bellek', s.ram)); g.appendChild(gauge('Pil', s.batt, s.charging ? ' ⚡' : '')); }
        draw({ cpu: null, ram: null, batt: null });
        function refresh() {
          msg.textContent = 'Ölçülüyor…'; var t0 = Date.now() - 2000;
          api.sendCmd('cmd', 'sistem', 'Sistem durumu').then(function () {
            var tries = 0; (function poll() {
              if (destroyed) return; tries++;
              api.run('aethrionDeskFeed', { deviceId: api.deviceId(), limit: 12 }).then(function (r) {
                var ev = ((r && r.events) || []).filter(function (e) { return e.type === 'ok' && /^SISTEM /.test(e.text) && new Date(e.at).getTime() >= t0; }), last = ev[ev.length - 1], s = last && parseStats(last.text);
                if (s) { draw(s); msg.textContent = 'Güncellendi ' + new Date().toLocaleTimeString('tr-TR'); }
                else if (tries < 6) w.setTimeout(poll, 1500); else msg.textContent = 'Ajan yanıt vermedi. Hızlı mod kapalıysa PC’de onay ver ya da ajanı --hizli ile aç.';
              }).catch(function (e) { msg.textContent = (e && e.message) || 'Okunamadı.'; });
            })();
          }).catch(function (e) { msg.textContent = (e && e.message) || 'Gönderilemedi.'; });
        }
        var row = el('div', 'dk-row'); row.appendChild(btn('Yenile', 's', refresh)); var l = el('label', 'dk-chk'), c = el('input'); c.type = 'checkbox'; c.onchange = function () { if (sysAuto) { w.clearInterval(sysAuto); sysAuto = null; } if (c.checked) { refresh(); sysAuto = w.setInterval(function () { if (!d.hidden) refresh(); }, 30000); } }; l.appendChild(c); l.appendChild(el('span', '', ' 30 sn’de bir')); row.appendChild(l); box.appendChild(row);
      },
      volume: function (box) {
        box.appendChild(el('h3', '', '🔊 Ses ve medya')); var row = el('div', 'dk-media');
        ['prev', 'play_pause', 'next', 'vol_down', 'mute', 'vol_up'].forEach(function (m) { row.appendChild(btn(MEDIA[m][0], 'dk-m', function () { vibrate(); api.sendCmd('cmd', 'medya ' + m, MEDIA[m][1]).then(function () { status('✓ ' + MEDIA[m][1]); }, function (e) { status((e && e.message) || 'Gönderilemedi', true); }); }, MEDIA[m][1])); });
        box.appendChild(row);
      },
      live: function (box) {
        box.appendChild(el('h3', '', '🖥 Canlı ekran')); var img = el('img'); img.alt = 'PC ekranı'; img.style.display = 'none'; var msg = el('div', 'mut', 'Kapalı.'); var busy = false, miss = 0;
        function pollLive(action) { if (busy) return; busy = true; api.run('aethrionDeskLive', { deviceId: api.deviceId(), action: action }).then(function (r) { busy = false; if (r && r.frame) { miss = 0; img.style.display = 'block'; img.src = 'data:image/jpeg;base64,' + r.frame; msg.textContent = '🔴 Canlı'; } else { miss++; msg.textContent = miss > 6 ? 'Görüntü gelmiyor: PC’de «Canlı ekran» izni kapalı olabilir.' : 'Görüntü bekleniyor…'; } }, function (e) { busy = false; msg.textContent = (e && e.message) || 'Bağlanamadı.'; }); }
        var row = el('div', 'dk-row');
        row.appendChild(btn('▶ İzle', 's', function () { if (!api.deviceId()) { status('Önce bir bilgisayar seç.', true); return; } if (liveTimer) w.clearInterval(liveTimer); miss = 0; pollLive('start'); liveTimer = w.setInterval(function () { if (!d.hidden) pollLive('get'); }, 1500); }));
        row.appendChild(btn('■ Durdur', 's', function () { if (liveTimer) { w.clearInterval(liveTimer); liveTimer = null; } img.style.display = 'none'; img.removeAttribute('src'); msg.textContent = 'Kapalı.'; if (api.deviceId()) api.run('aethrionDeskLive', { deviceId: api.deviceId(), action: 'stop' }).catch(function () {}); }));
        box.appendChild(row); box.appendChild(img); box.appendChild(msg);
      },
      notes: function (box) {
        box.appendChild(el('h3', '', '📝 Not')); var ta = el('textarea'); ta.rows = 4; ta.maxLength = 2000; ta.placeholder = 'Hızlı not (yalnızca bu cihazda saklanır)'; ta.setAttribute('aria-label', 'Hızlı not');
        try { ta.value = w.localStorage.getItem(LS_NOTES) || ''; } catch (_) {} ta.oninput = function () { try { w.localStorage.setItem(LS_NOTES, ta.value); } catch (_) {} }; box.appendChild(ta);
      }
    };

    function renderAll() { renderTabs(); renderGrid(); renderWidgets(); }
    function build() {
      host.textContent = '';
      var root = el('div', 'dk'); root.setAttribute('data-ae-keep', ''); var bar = el('div', 'dk-bar'), tabs = el('div', 'dk-tabs'), tools = el('div', 'dk-tools');
      tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Profiller');
      tools.appendChild(btn('⏻ PC’yi uyandır', 's', function () { api.wake(); }, 'PC’yi uyandır'));
      var eb = btn('✏️ Düzenle', 's', function () { editing = !editing; eb.textContent = editing ? '✔ Bitti' : '✏️ Düzenle'; eb.setAttribute('aria-pressed', editing ? 'true' : 'false'); renderTabs(); renderGrid(); }, 'Düzenleme modu'); eb.setAttribute('aria-pressed', 'false'); tools.appendChild(eb);
      tools.appendChild(btn('⛶', 's', function () { var de = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (de.requestFullscreen) de.requestFullscreen().catch(function () {}); }, 'Tam ekran'));
      var wl = btn('💡', 's', function () { if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; wl.classList.remove('act'); status('Ekran kapanabilir.'); return; } if (!w.navigator.wakeLock) { status('Bu tarayıcı ekranı açık tutmayı desteklemiyor.', true); return; } w.navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; wl.classList.add('act'); status('Ekran açık kalacak 💡'); l.addEventListener('release', function () { wakeLock = null; wl.classList.remove('act'); }); }, function () { status('Ekran açık tutulamadı.', true); }); }, 'Ekranı açık tut'); tools.appendChild(wl);
      tools.appendChild(btn('⚙', 's', settingsDialog, 'Ayarlar'));
      bar.appendChild(tabs); bar.appendChild(tools); root.appendChild(bar);
      var main = el('div', 'dk-main'); main.appendChild(el('aside', 'dk-wid')); var grid = el('section', 'dk-grid'); grid.setAttribute('aria-label', 'Tuşlar'); main.appendChild(grid); root.appendChild(main);
      statusEl = el('div', 'dk-status'); statusEl.setAttribute('role', 'status'); root.appendChild(statusEl);
      host.appendChild(root); renderAll();
    }
    build();
    if (!keyboardBound) {
      keyboardBound = true;
      d.addEventListener('keydown', function (e) {
        if (destroyed || editing || e.ctrlKey || e.metaKey || e.altKey) return;
        var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || host.querySelector('.dk-modal')) return;
        if (!/^[0-9]$/.test(e.key)) return; var idx = (Number(e.key) + 9) % 10, k = prof().keys[idx]; if (k) { e.preventDefault(); press(k, host.querySelectorAll('.dk-grid .dk-key')[idx]); }
      });
    }
    /* hesaptaki düzeni al (varsa yerelin yerine geçer; yoksa yereli yükle) */
    api.run('aethrionDeckLoad', {}).then(function (r) {
      var cloud = r && r.layout && sanitize(r.layout);
      if (cloud) { layout = cloud; saveLocal(layout); renderAll(); status('Düzen hesabından yüklendi ✓'); }
      else { api.run('aethrionDeckSave', { layout: layout }).catch(function () {}); }
    }).catch(function () {});
    return { destroy: function () { destroyed = true; stopTimers(); if (wakeLock) { try { wakeLock.release(); } catch (_) {} } }, press: press, layout: function () { return layout; } };
  }

  w.AethrionDeck = { mount: mount, sanitize: sanitize, actionToCmd: actionToCmd, defaultLayout: defaultLayout, parseStats: parseStats };
})(window, document);
