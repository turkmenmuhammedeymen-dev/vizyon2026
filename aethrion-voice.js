/* AETHRION ortak sesli yanıt (TTS) + daha doğru ses tanıma ayarları.
   Tüm JARVIS panelleri window.aethrionSpeak kullanır: en doğal Türkçe sesi seçer, metni temizler, cümlelere böler,
   Chrome'un uzun metinde sesi kesme hatasını önler ve ilk tıklamada ses kilidini açar. */
(function (w, d) {
  'use strict';
  if (w.aethrionSpeak) return;
  var SS = w.speechSynthesis, U = w.SpeechSynthesisUtterance;
  if (!SS || !U) { w.aethrionSpeak = function () { return false; }; w.aethrionStopSpeak = function () { }; return; }
  var KEY = 'aeLvVoiceName', keep = null, gen = 0;
  function saved() { try { return w.localStorage.getItem(KEY) || ''; } catch (_) { return ''; } }
  function score(v, l) {
    var vl = String(v.lang || '').toLowerCase().replace('_', '-'), b = l.slice(0, 2).toLowerCase(), s = 0, n = String(v.name || '');
    if (vl.indexOf(b) !== 0) return -1;
    if (vl === l.toLowerCase()) s += 20;
    if (/neural|natural|online/i.test(n)) s += 60;
    if (/enhanced|premium|yelda|emel|filiz/i.test(n)) s += 30;
    if (/google/i.test(n)) s += 35;
    if (/microsoft/i.test(n)) s += 20;
    if (/espeak|compact/i.test(n)) s -= 25;
    if (!v.localService) s += 5;
    return s + 1;
  }
  function pick(l) {
    var vs = SS.getVoices() || [], name = saved(), f;
    if (name) { f = vs.filter(function (v) { return v.name === name; })[0]; if (f) return f; }
    var best = null, bs = 0; vs.forEach(function (v) { var s = score(v, l); if (s > bs) { bs = s; best = v; } }); return best;
  }
  function clean(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' kod bloğu ').replace(/`([^`]*)`/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' bağlantı ').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, ' ').replace(/[*_#>~|]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function chunks(t) {
    var out = [], parts = t.match(/[^.!?…\n]+[.!?…]*/g) || [t], cur = '';
    parts.forEach(function (p) {
      p = p.trim(); if (!p) return;
      if ((cur + ' ' + p).length > 160) { if (cur) out.push(cur); cur = p; while (cur.length > 200) { var i = cur.lastIndexOf(' ', 180); if (i < 40) i = 180; out.push(cur.slice(0, i)); cur = cur.slice(i).trim(); } }
      else cur = cur ? cur + ' ' + p : p;
    });
    if (cur) out.push(cur); return out.slice(0, 40);
  }
  function whenVoices(cb) {
    if ((SS.getVoices() || []).length) return cb();
    var done = false; function go() { if (!done) { done = true; cb(); } }
    try { SS.addEventListener('voiceschanged', go, { once: true }); } catch (_) { }
    w.setTimeout(go, 1200);
  }
  function stopKeep() { if (keep) { w.clearInterval(keep); keep = null; } }
  function stop() { gen++; stopKeep(); try { SS.cancel(); } catch (_) { } }
  var unlocked = false;
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { var u = new U(' '); u.volume = 0; u.__aeLv = true; SS.speak(u); } catch (_) { }
    SS.getVoices();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (e) { d.addEventListener(e, unlock, { passive: true }); });

  function speak(text, o) {
    o = o || {}; var lang = o.lang || 'tr-TR', parts = chunks(clean(text));
    if (!parts.length) { if (o.onend) o.onend(); return false; }
    stop(); var my = gen;
    w.setTimeout(function () {
      whenVoices(function () {
        if (my !== gen) return;
        var v = pick(lang);
        parts.forEach(function (c, i) {
          var u = new U(c); u.__aeLv = true; u.lang = (v && v.lang) || lang; if (v) u.voice = v;
          u.rate = o.rate || 1; u.pitch = 1; u.volume = o.volume == null ? 1 : o.volume;
          if (i === 0 && o.onstart) u.onstart = o.onstart;
          if (i === parts.length - 1) u.onend = function () { if (my === gen) { stopKeep(); if (o.onend) o.onend(); } };
          u.onerror = function (e) { if (my !== gen || (e && (e.error === 'canceled' || e.error === 'interrupted'))) return; stopKeep(); if (o.onerror) o.onerror(e); };
          SS.speak(u);
        });
        stopKeep(); keep = w.setInterval(function () { if (SS.speaking && !SS.paused) { SS.pause(); SS.resume(); } else if (!SS.speaking) stopKeep(); }, 9000);
      });
    }, 80);
    return true;
  }
  w.aethrionSpeak = speak; w.aethrionStopSpeak = stop;

  /* Ses tanıma: varsayılan Türkçe, birden çok aday (tarayıcı en güvenilirini seçer) */
  ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(function (name) {
    var Orig = w[name]; if (!Orig || Orig.__aeV) return;
    var Wrapped = function () {
      var r = new Orig();
      try { r.lang = 'tr-TR'; r.maxAlternatives = 3; } catch (_) { }
      return r;
    };
    Wrapped.prototype = Orig.prototype; Wrapped.__aeV = true; try { w[name] = Wrapped; } catch (_) { }
  });
})(window, document);
