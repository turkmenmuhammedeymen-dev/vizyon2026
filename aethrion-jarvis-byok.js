/* AETHRION JARVIS — Bulut modeller (kendi API anahtarın). OpenAI, NVIDIA NIM, OpenRouter, Groq, Google Gemini (OpenAI uyumlu uç noktaları).
 * Güvenlik: anahtarı SEN girersin; kodda/depoda anahtar yoktur, AETHRION sunucusuna gönderilmez. Varsayılan: yalnızca bu oturum (sessionStorage);
 * «Bu cihazda hatırla» seçersen localStorage. İstek yalnızca aşağıdaki sabit HTTPS adreslerine gider (CSP de bunlarla sınırlı).
 * Sıra: etkin sağlayıcılar tek tek denenir; biri hata verirse sıradakine geçilir; hiçbiri yanıt vermezse yerel Ollama / AETHRION AI devreye girer. */
(function (w, d) {
  'use strict';
  if (w.AethrionByok) return;
  var KEY = 'aethrion_byok_v1';
  var P = [
    { id: 'openai', name: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', hint: 'platform.openai.com → API keys (sk-…)' },
    { id: 'nvidia', name: 'NVIDIA NIM', url: 'https://integrate.api.nvidia.com/v1/chat/completions', model: 'meta/llama-3.1-8b-instruct', hint: 'build.nvidia.com → API key (nvapi-…). Tarayıcı CORS’u engellerse OpenRouter/Groq kullan.' },
    { id: 'openrouter', name: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions', model: 'openai/gpt-4o-mini', hint: 'openrouter.ai → Keys (sk-or-…)' },
    { id: 'groq', name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile', hint: 'console.groq.com → API Keys (gsk_…)' },
    { id: 'gemini', name: 'Google Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash', hint: 'aistudio.google.com → API key' }
  ];
  var mem = null;
  function pById(id) { for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }
  function load() {
    var o = null;
    try { o = JSON.parse(w.sessionStorage.getItem(KEY)); } catch (_) {}
    if (!o) { try { o = JSON.parse(w.localStorage.getItem(KEY)); } catch (_) {} }
    o = o || mem || {};
    var cfg = { remember: !!o.remember, mode: o.mode === 'seq' ? 'seq' : 'race', items: {} };
    P.forEach(function (p) { var x = (o.items || {})[p.id] || {}; cfg.items[p.id] = { on: !!x.on, key: String(x.key || '').slice(0, 300), model: String(x.model || p.model).slice(0, 80) }; });
    return cfg;
  }
  function save(cfg) {
    mem = cfg;
    try { w.sessionStorage.removeItem(KEY); w.localStorage.removeItem(KEY); } catch (_) {}
    try { (cfg.remember ? w.localStorage : w.sessionStorage).setItem(KEY, JSON.stringify(cfg)); } catch (_) {}
  }
  function validKey(k) { return /^[A-Za-z0-9._\-]{16,300}$/.test(String(k || '')); }
  function active() { var c = load(); return P.some(function (p) { var x = c.items[p.id]; return x.on && validKey(x.key); }); }
  function build(p, key, model, messages) {
    return { url: p.url, init: { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model: model, messages: messages, temperature: 0.4, max_tokens: 700, stream: false }) } };
  }
  function parse(j) { var t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content; return typeof t === 'string' ? t.trim() : ''; }
  /* Katılımcılar: etkin bulut sağlayıcıları + (varsa) extras [{name, run(signal)->Promise<text>}] (ör. yerel Ollama).
     mode 'race': hepsi aynı anda sorulur, İLK başarılı yanıt kazanır, kalanlar iptal edilir. mode 'seq': sırayla denenir. */
  function ask(messages, extras) {
    var c = load(), parts = [];
    P.forEach(function (p) {
      var x = c.items[p.id]; if (!(x.on && validKey(x.key))) return;
      parts.push({ name: p.name, run: function (signal) {
        var r = build(p, x.key, x.model, messages); if (signal) r.init.signal = signal;
        return w.fetch(r.url, r.init).then(function (res) { if (!res.ok) throw new Error(p.name + ' HTTP ' + res.status); return res.json(); })
          .then(function (j) { var t = parse(j); if (!t) throw new Error(p.name + ' boş yanıt'); return t; });
      } });
    });
    (extras || []).forEach(function (e) { parts.push(e); });
    if (!parts.length) return Promise.reject(new Error('etkin sağlayıcı yok'));
    function guarded(part, outer) {
      var ctl = typeof AbortController === 'function' ? new AbortController() : null, tm = w.setTimeout(function () { ctl && ctl.abort(); }, 45000);
      if (outer) outer.push(ctl);
      return part.run(ctl ? ctl.signal : undefined).then(function (t) { w.clearTimeout(tm); return { text: t, provider: part.name }; }, function (e) { w.clearTimeout(tm); throw new Error(String((e && e.message) || e).slice(0, 80)); });
    }
    if (c.mode === 'seq') {
      var errs = [];
      var step = function (i) { if (i >= parts.length) return Promise.reject(new Error(errs.join('; '))); return guarded(parts[i]).catch(function (e) { errs.push(e.message); return step(i + 1); }); };
      return step(0);
    }
    return new Promise(function (resolve, reject) {
      var ctls = [], left = parts.length, errs2 = [], done = false;
      parts.forEach(function (part) {
        guarded(part, ctls).then(function (r) { if (done) return; done = true; ctls.forEach(function (k) { try { k && k.abort(); } catch (_) {} }); resolve(r); },
          function (e) { errs2.push(e.message); if (--left === 0 && !done) reject(new Error(errs2.join('; '))); });
      });
    });
  }
  function api() { return w.AethrionHud && w.AethrionHud.api; }
  function openPanel() {
    var A = api(); if (!A) return;
    A.win('byok', '🔑 BULUT MODELLER (kendi anahtarın)', function (wn) {
      var c = load(), out = A.h('small', null, ''), rows = {};
      wn.append(A.h('small', null, 'Kendi API anahtarınla OpenAI, NVIDIA, OpenRouter, Groq veya Gemini’yi JARVIS’e bağla. Anahtar yalnızca bu tarayıcıda durur; AETHRION sunucusuna gönderilmez, kodda yer almaz. Etkin olanlar (ve açıksa yerel Ollama) yarışır: hangisinden yanıt önce gelirse JARVIS onu kullanır; istersen sıralı moda al.'));
      P.forEach(function (p) {
        var x = c.items[p.id], card = A.h('div', 'ah-card'); card.style.margin = '8px 0';
        var on = d.createElement('input'); on.type = 'checkbox'; on.checked = x.on; on.style.width = 'auto';
        var k = d.createElement('input'); k.type = 'password'; k.autocomplete = 'off'; k.spellcheck = false; k.placeholder = 'API anahtarı'; k.value = x.key; k.maxLength = 300;
        var m = d.createElement('input'); m.value = x.model; m.maxLength = 80;
        var l = A.h('label', null, ''); l.append(on, d.createTextNode(' ' + p.name + ' etkin'));
        card.append(l, A.h('small', null, p.hint), k, A.h('label', null, 'Model'), m); wn.append(card); rows[p.id] = { on: on, k: k, m: m };
      });
      var md = d.createElement('select'); [['race', 'Yarış: hepsine aynı anda sor, ilk yanıt veren kazanır (en hızlı; birden çok kota harcar)'], ['seq', 'Sıralı: yukarıdan aşağı tek tek dene (tasarruflu)']].forEach(function (o) { var op = d.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (c.mode === o[0]) op.selected = true; md.append(op); });
      var rem = d.createElement('input'); rem.type = 'checkbox'; rem.checked = c.remember; rem.style.width = 'auto';
      var rl = A.h('label', null, ''); rl.append(rem, d.createTextNode(' Bu cihazda hatırla (kapalıysa tarayıcı sekmesi kapanınca silinir)'));
      function store() {
        var n = { remember: rem.checked, mode: md.value, items: {} };
        P.forEach(function (p) { var r = rows[p.id]; n.items[p.id] = { on: r.on.checked, key: r.k.value.trim(), model: r.m.value.trim() || p.model }; });
        var bad = P.filter(function (p) { var x = n.items[p.id]; return x.on && !validKey(x.key); });
        if (bad.length) { out.textContent = 'Anahtar geçersiz görünüyor: ' + bad.map(function (p) { return p.name; }).join(', '); return null; }
        save(n); return n;
      }
      wn.append(A.h('label', null, 'Yanıt modu'), md, rl, out,
        A.btn('Kaydet', 'ah-b', function () { var n = store(); if (n) { out.textContent = 'Kaydedildi.'; say2('Bulut modeller güncellendi.'); } }),
        A.btn('Dene', 'ah-b', function () { if (!store()) return; out.textContent = 'Deneniyor…'; ask([{ role: 'user', content: 'Sadece "tamam" yaz.' }]).then(function (r) { out.textContent = '✓ ' + r.provider + ' yanıt verdi.'; }, function (e) { out.textContent = 'Başarısız: ' + String(e && e.message || e).slice(0, 160); }); }),
        A.btn('Anahtarları sil', 'ah-b', function () { save({ remember: false, mode: 'race', items: {} }); P.forEach(function (p) { rows[p.id].k.value = ''; rows[p.id].on.checked = false; }); out.textContent = 'Tüm anahtarlar bu cihazdan silindi.'; }));
    });
  }
  function say2(t) { var a = api(); if (a && w.AethrionHud.isOpen()) a.say(t); }
  function command(text) {
    var t = String(text || '').toLocaleLowerCase('tr-TR');
    if (/(bulut model|api anahtar|openai|nvidia|openrouter|groq|gemini).*(ayar|bağla|ekle|aç|kur)|^(bulut modeller?|api anahtarlar[ıi])$/.test(t)) { openPanel(); return true; }
    return false;
  }
  function init() {
    if (!w.AethrionHud) return false;
    w.AethrionHud.addCommand(command); w.AethrionHud.addDock('🔑 Bulut modeller', openPanel); return true;
  }
  w.AethrionByok = { load: load, save: save, providers: P, build: build, parse: parse, ask: ask, active: active, validKey: validKey, open: openPanel };
  function start() { if (!init()) { var n = 0, iv = w.setInterval(function () { if (init() || ++n > 100) w.clearInterval(iv); }, 200); } }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
