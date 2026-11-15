/* AETHRION ağ katmanı: sunucu çağrılarına zaman aşımı ve anlaşılır hata iletileri ekler.
   - "Invalid function": özelliğin sunucu dosyası Back4App'e henüz yüklenmemiş.
   - Yanıt gelmezse sonsuza dek "Yükleniyor…" kalmaz; zaman aşımında net bir mesaj döner. */
(function (w) {
  'use strict';
  if (w.__aethrionNet) return; w.__aethrionNet = true;
  var SLOW = /^(aethrion(Chat|Deep|Run|Gen|Vision|Meeting|Deck|Mini|Agent|Doc|Translate|Research|Coach|Studio)|vizyon|generate|analyze|translate|aiProxy|runAI)/i;
  function isStaff() { try { var u = w.Parse.User.current(); var r = String(u && (u.get('role') || '')).toLowerCase(); return r === 'founder' || r === 'admin' || r === 'kurucu'; } catch (e) { return false; } }
  function wrapErr(name, e) {
    var m = String((e && (e.message || e.error)) || e || '');
    if (/Invalid function/i.test(m)) {
      try { console.warn('[AETHRION] Sunucuda tanımsız fonksiyon:', name); } catch (_) { }
      var x = new Error(isStaff() ? 'Sunucu güncel değil: "' + name + '" Back4App\'e yüklenmemiş. back4app klasörünü yeniden yükle.' : 'Bu özellik şu an sunucuda yayında değil. Kısa süre sonra tekrar dene.');
      x.code = e && e.code; x.aethrionMissing = true; return x;
    }
    if (/Invalid session token|invalid session/i.test(m) || (e && e.code === 209)) { var s = new Error('Oturum süresi dolmuş. Lütfen çıkış yapıp yeniden giriş yap.'); s.code = 209; return s; }
    if (/XMLHttpRequest|Failed to fetch|NetworkError|ConnectionFailed/i.test(m) || (e && e.code === 100)) { var n = new Error('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.'); n.code = 100; return n; }
    return e;
  }
  function patch() {
    var P = w.Parse; if (!P || !P.Cloud || typeof P.Cloud.run !== 'function' || P.Cloud.run.__ae) return !!(P && P.Cloud && P.Cloud.run && P.Cloud.run.__ae);
    var orig = P.Cloud.run;
    var wrapped = function (name, params, options) {
      var limit = SLOW.test(String(name)) ? 180000 : 90000;
      return new Promise(function (resolve, reject) {
        var done = false, t = w.setTimeout(function () { if (done) return; done = true; var e = new Error('Sunucu yanıt vermedi. Biraz sonra tekrar dene.'); e.code = 124; reject(e); }, limit);
        var p; try { p = orig.call(P.Cloud, name, params, options); } catch (e) { done = true; w.clearTimeout(t); return reject(wrapErr(name, e)); }
        Promise.resolve(p).then(function (r) { if (!done) { done = true; w.clearTimeout(t); resolve(r); } }, function (e) { if (!done) { done = true; w.clearTimeout(t); reject(wrapErr(name, e)); } });
      });
    };
    wrapped.__ae = true; P.Cloud.run = wrapped; return true;
  }
  (function wait(n) { if (!patch() && n < 200) w.setTimeout(function () { wait(n + 1); }, 100); })(0);
})(window);
