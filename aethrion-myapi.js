/* AETHRION «Kendi API Anahtarımı Kullan» — anahtar kasası + mod seçici (ana ekran yapay zekâ sohbeti).
 * Sunucu tarafı mevcut: saveUserApiKey / getUserApiKeys / getUserApiKeyValue / deleteUserApiKey / setApiPassword / callCustomAIWithKeys.
 * Anahtarlar sunucuda AES-256-GCM ile şifrelenir; değeri görmek için API şifresi SUNUCUDA doğrulanır. Tarayıcıda anahtar saklanmaz.
 * Modlar: Site modelleri (AETHRION AI, 28 model) · Kendi API'm (hepsi tek tek) · Seçtiklerim. Kendi API başarısız olursa site modeline geçilir. */
(function (w, d) {
  'use strict';
  if (w.__aethrionMyApi) return; w.__aethrionMyApi = true;
  var MODE_KEY = 'aethrion_myapi_mode', PROV = ['OpenAI', 'Anthropic', 'Groq', 'DeepSeek', 'Gemini', 'OpenRouter', 'Mistral', 'DeepInfra', 'Together', 'Cohere', 'Perplexity', 'Cerebras'];
  var st = { keys: [], hasPw: false, sel: {} };
  function run(fn, p) { if (!w.Parse || !w.Parse.Cloud) return Promise.reject(new Error('Bağlantı hazır değil.')); return w.Parse.Cloud.run(fn, p || {}); }
  function me() { try { return w.Parse && w.Parse.User && w.Parse.User.current && w.Parse.User.current(); } catch (_) { return null; } }
  function note(m, t) { try { if (typeof w.showNotification === 'function') return w.showNotification(m, t || 'info'); } catch (_) {} try { w.alert(m); } catch (_) {} }
  function h(tag, attrs, kids) {
    var e = d.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); }); else if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? d.createTextNode(c) : c); });
    return e;
  }
  var CSS = '#aeMyApi{position:fixed;inset:0;z-index:2147482000;background:rgba(0,8,6,.82);display:flex;align-items:flex-start;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px 12px;overflow:auto;-webkit-overflow-scrolling:touch}' +
    '#aeMyApi .box{width:100%;max-width:560px;background:#031a15;color:#e2f5f1;border:1px solid rgba(136,199,188,.25);border-radius:16px;padding:16px;font:500 14px/1.55 Inter,system-ui,sans-serif;margin:auto 0}' +
    '#aeMyApi h2{margin:0 0 6px;font-size:18px;color:#70e4d7}#aeMyApi h3{margin:14px 0 6px;font-size:14px;color:#9fe9df}#aeMyApi p,#aeMyApi small{color:#94b8b1}' +
    '#aeMyApi input,#aeMyApi select{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(136,199,188,.25);background:#06231d;color:#e2f5f1;font:inherit;margin:4px 0}' +
    '#aeMyApi button{padding:10px 14px;border-radius:10px;border:1px solid rgba(136,199,188,.25);background:#0b3a31;color:#e2f5f1;font:700 13px inherit;cursor:pointer;margin:4px 6px 4px 0}' +
    '#aeMyApi button.p{background:linear-gradient(135deg,#007f6e,#00a28e);border:0;color:#fff}#aeMyApi button.x{color:#ffb4b4}' +
    '#aeMyApi .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px;border:1px solid rgba(136,199,188,.15);border-radius:10px;margin:6px 0}#aeMyApi .row b{flex:1;min-width:0;word-break:break-word}' +
    '#aeMyApi .chips button{padding:6px 10px;font-weight:600}#aeMyApi .row input[type=checkbox]{width:auto;margin:0}#aeMyApi .err{color:#ffb4b4}';
  function css() { if (d.getElementById('aeMyApiCss')) return; var s = h('style', { id: 'aeMyApiCss' }); s.textContent = CSS; d.head.appendChild(s); }
  function mode() { var m = null; try { m = JSON.parse(w.localStorage.getItem(MODE_KEY)); } catch (_) {} return m && (m.mode === 'all' || m.mode === 'selected') ? m : { mode: 'site' }; }
  function applyMode(m) {
    try { w.localStorage.setItem(MODE_KEY, JSON.stringify(m)); } catch (_) {}
    if (m.mode === 'site') { w.currentAIMode = 'site'; w.customAIMode = null; w.customAIKeyIds = null; }
    else { w.currentAIMode = 'custom'; w.customAIMode = m.mode; w.customAIKeyIds = m.mode === 'all' ? 'all' : (m.ids || []); }
    var a = d.getElementById('btnSiteAI'), b = d.getElementById('btnCustomAI'), s = d.getElementById('apiModeStatus');
    if (a) a.classList.toggle('active', m.mode === 'site'); if (b) b.classList.toggle('active', m.mode !== 'site');
    if (s) { s.textContent = ''; s.appendChild(d.createTextNode('Aktif mod: ')); var sp = h('span', { style: 'color:var(--accent2);font-weight:700', text: m.mode === 'site' ? '🌐 AETHRION AI (Çoklu Model Tek Çatı)' : m.mode === 'all' ? '🔑 Kendi API anahtarlarım (hepsi, tek tek)' : '🔑 Kendi API anahtarlarım (seçtiklerim)' }); s.appendChild(sp); }
  }
  function close() { var m = d.getElementById('aeMyApi'); if (m) m.remove(); d.removeEventListener('keydown', esc); }
  function esc(e) { if (e.key === 'Escape') close(); }
  function load() { return run('getUserApiKeys').then(function (r) { st.keys = (r && r.apiKeys) || []; st.hasPw = !!(r && r.hasPassword); }); }
  function render() {
    var root = d.getElementById('aeMyApi'); if (!root) return; var box = root.querySelector('.box'); box.textContent = '';
    var m = mode(), msg = h('p', { 'class': 'err', 'aria-live': 'polite' });
    box.appendChild(h('h2', { text: '🔑 Kendi API Anahtarlarım' }));
    box.appendChild(h('p', { text: 'Anahtarların sunucuda şifrelenerek saklanır. Sohbette sırayla (tek tek) denenir; hiçbiri yanıt vermezse site modellerine (AETHRION AI) geçilir. Site modelleri için kendi anahtarına gerek yok.' }));
    if (!st.hasPw) {
      var p1 = h('input', { type: 'password', placeholder: 'API şifresi (en az 8 karakter)', autocomplete: 'new-password', maxlength: '100' }), p2 = h('input', { type: 'password', placeholder: 'API şifresi (tekrar)', autocomplete: 'new-password', maxlength: '100' });
      box.appendChild(h('h3', { text: '1 · API şifresi belirle' }));
      box.appendChild(h('small', { text: 'Anahtarlarını görmek için bu şifre istenir. Unutursan anahtarı silip yeniden eklersin.' }));
      box.appendChild(p1); box.appendChild(p2);
      box.appendChild(h('button', { 'class': 'p', text: 'Şifreyi kaydet', on: { click: function () {
        if (p1.value.length < 8) { msg.textContent = 'Şifre en az 8 karakter olmalı.'; return; } if (p1.value !== p2.value) { msg.textContent = 'Şifreler eşleşmiyor.'; return; }
        run('setApiPassword', { password: p1.value }).then(function () { note('API şifren belirlendi.', 'success'); return load(); }).then(render, function (e) { msg.textContent = (e && e.message) || 'Kaydedilemedi.'; });
      } } }));
    }
    var name = h('input', { placeholder: 'Sanal isim (ör. OpenAI kişisel)', maxlength: '60' }), val = h('input', { type: 'password', placeholder: 'API anahtarı', autocomplete: 'off', spellcheck: 'false', maxlength: '300' });
    box.appendChild(h('h3', { text: st.hasPw ? 'Anahtar ekle' : '2 · Anahtar ekle' }));
    box.appendChild(h('small', { text: 'İsmin içinde sağlayıcı adı geçmeli (sistem sağlayıcıyı isimden tanır). Tıkla:' }));
    var chips = h('div', { 'class': 'chips' }); PROV.forEach(function (n) { chips.appendChild(h('button', { type: 'button', text: n, on: { click: function () { name.value = n + ' kişisel'; } } })); }); box.appendChild(chips);
    box.appendChild(name); box.appendChild(val);
    box.appendChild(h('button', { 'class': 'p', text: 'Anahtarı kaydet', on: { click: function () {
      if (!st.hasPw) { msg.textContent = 'Önce API şifresi belirle.'; return; } if (name.value.trim().length < 2 || val.value.trim().length < 8) { msg.textContent = 'İsim ve geçerli bir anahtar gir.'; return; }
      run('saveUserApiKey', { name: name.value.trim(), value: val.value.trim() }).then(function () { val.value = ''; note('Anahtar kaydedildi.', 'success'); return load(); }).then(render, function (e) { msg.textContent = (e && e.message) || 'Kaydedilemedi.'; });
    } } }));
    box.appendChild(h('h3', { text: 'Kayıtlı anahtarlar (' + st.keys.length + ')' }));
    if (!st.keys.length) box.appendChild(h('p', { text: 'Henüz anahtar yok.' }));
    st.keys.forEach(function (k) {
      var cb = h('input', { type: 'checkbox', 'aria-label': k.name + ' seç' }); cb.checked = m.mode === 'selected' ? (m.ids || []).indexOf(k.id) !== -1 : !!st.sel[k.id]; cb.addEventListener('change', function () { st.sel[k.id] = cb.checked; });
      var row = h('div', { 'class': 'row' }, [cb, h('b', { text: k.name })]);
      row.appendChild(h('button', { type: 'button', text: '👁 Göster', on: { click: function () {
        var pw = w.prompt('API şifreni gir:'); if (!pw) return;
        run('getUserApiKeyValue', { keyId: k.id, password: pw }).then(function (r) { w.prompt('Anahtar (kopyala):', r.value); }, function (e) { note((e && e.message) || 'Gösterilemedi.', 'error'); });
      } } }));
      row.appendChild(h('button', { type: 'button', 'class': 'x', text: '🗑', 'aria-label': k.name + ' sil', on: { click: function () {
        if (!w.confirm('“' + k.name + '” silinsin mi?')) return; run('deleteUserApiKey', { keyId: k.id }).then(load).then(render, function (e) { note((e && e.message) || 'Silinemedi.', 'error'); });
      } } }));
      box.appendChild(row);
    });
    box.appendChild(h('h3', { text: 'Hangisi kullanılsın?' }));
    var sel = h('select', { 'aria-label': 'Yapay zekâ modu' }); [['site', '🌐 Site modelleri (AETHRION AI)'], ['all', '🔑 Kendi API anahtarlarım — hepsi, tek tek'], ['selected', '🔑 Yalnızca işaretlediklerim']].forEach(function (o) { var op = h('option', { value: o[0], text: o[1] }); if (m.mode === o[0]) op.selected = true; sel.appendChild(op); });
    box.appendChild(sel);
    box.appendChild(h('button', { 'class': 'p', text: 'Uygula', on: { click: function () {
      var v = sel.value; if (v !== 'site' && !st.keys.length) { msg.textContent = 'Önce en az bir anahtar ekle.'; return; }
      var ids = st.keys.filter(function (k) { return st.sel[k.id] || (m.mode === 'selected' && (m.ids || []).indexOf(k.id) !== -1 && st.sel[k.id] !== false); }).map(function (k) { return k.id; });
      if (v === 'selected' && !ids.length) { msg.textContent = 'Kullanılacak anahtarları işaretle.'; return; }
      applyMode(v === 'selected' ? { mode: 'selected', ids: ids } : { mode: v }); note(v === 'site' ? 'Site modelleri kullanılacak.' : 'Kendi API anahtarların kullanılacak (başarısız olursa site modeline geçilir).', 'success'); close();
    } } }));
    box.appendChild(h('button', { text: 'Kapat', on: { click: close } })); box.appendChild(msg);
  }
  function open() {
    if (!me()) { note('Bu özelliği kullanmak için giriş yapmalısınız!', 'error'); return; }
    css(); close(); var root = h('div', { id: 'aeMyApi', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Kendi API anahtarlarım' }, [h('div', { 'class': 'box' }, [h('p', { text: 'Yükleniyor…' })])]);
    root.addEventListener('click', function (e) { if (e.target === root) close(); }); d.body.appendChild(root); d.addEventListener('keydown', esc);
    load().then(render, function (e) { var b = root.querySelector('.box'); b.textContent = ''; b.appendChild(h('p', { 'class': 'err', text: (e && e.message) || 'Anahtarlar alınamadı.' })); b.appendChild(h('button', { text: 'Kapat', on: { click: close } })); });
  }
  function siteMode() { applyMode({ mode: 'site' }); if (!d.getElementById('dashboardAiMessages')) w.location.href = './aethrion-ai.html'; }
  function install() { w.openApiKeySelectionModal = open; w.switchToSiteAI = siteMode; w.openMyApi = open; }
  install(); [400, 1500, 4000, 9000].forEach(function (t) { w.setTimeout(install, t); }); w.addEventListener('load', install);
  function restore() { if (me()) { var m = mode(); if (m.mode !== 'site') applyMode(m); } }
  [800, 3000].forEach(function (t) { w.setTimeout(restore, t); });
  w.AethrionMyApi = { open: open, mode: mode, applyMode: applyMode };
})(window, document);
