/* AETHRION ağ katmanı: sunucu çağrılarına zaman aşımı ve anlaşılır hata iletileri ekler.
   - "Invalid function": özelliğin sunucu dosyası Back4App'e henüz yüklenmemiş.
   - Yanıt gelmezse sonsuza dek "Yükleniyor…" kalmaz; zaman aşımında net bir mesaj döner. */
(function (w) {
  'use strict';
  if (w.__aethrionNet) return; w.__aethrionNet = true;
  var SLOW = /^(aethrion(Chat|Deep|Run|Gen|Vision|Meeting|Deck|Mini|Agent|Doc|Translate|Research|Coach|Studio)|vizyon|generate|analyze|translate|aiProxy|runAI)/i;
  function isStaff() { try { var u = w.Parse.User.current(); var r = String(u && (u.get('role') || '')).toLowerCase(); return r === 'founder' || r === 'admin' || r === 'kurucu'; } catch (e) { return false; } }
  // Oturum: 1 saat hiç hareket yoksa "oturum kapandı" denir; öncesinde asla.
  var IDLE_LIMIT = 3600000, KEY = 'aethrion_last_activity', lastSeen = 0, locked = false;
  w.addEventListener('aethrion:logout', function () { locked = false; lastSeen = 0; });
  function stamp() { lastSeen = Date.now(); try { w.localStorage.setItem(KEY, String(lastSeen)); } catch (e) { } }
  function idleMs() { var t = lastSeen || Date.now(); try { t = Math.max(t, Number(w.localStorage.getItem(KEY)) || 0); } catch (e) { } return Date.now() - t; }
  function loggedIn() { try { return !!(w.Parse && w.Parse.User && w.Parse.User.current()); } catch (e) { return false; } }
  function lockUi() {
    if (locked || !loggedIn()) return; locked = true;
    var d = document.createElement('div'); d.id = 'aeSessionLock';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,12,8,.92);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif';
    d.innerHTML = '<div style="max-width:380px;background:#051d18;color:#fff;border:1px solid #274741;border-radius:16px;padding:26px;text-align:center"><h2 style="margin:0 0 10px;font-size:20px">Oturumunuz kapandı</h2><p style="margin:0 0 18px;color:#c7d8d5;line-height:1.5">1 saattir hiç işlem yapılmadı. Güvenliğin için çıkış yapıp tekrar girin.</p><button id="aeSessionBtn" style="background:#009173;color:#fff;border:0;border-radius:10px;padding:11px 20px;font-size:15px;cursor:pointer">Çıkış yap ve tekrar gir</button></div>';
    document.body.appendChild(d);
    d.querySelector('#aeSessionBtn').onclick = function () {
      var go = function () { try { w.localStorage.removeItem(KEY); w.localStorage.removeItem('aethrion_user'); } catch (e) { } if (d.parentNode) d.parentNode.removeChild(d); w.location.reload(); };
      if (typeof w.aethrionSoftLogout === 'function') { try { localStorage.removeItem(KEY); } catch (e) { } if (d.parentNode) d.parentNode.removeChild(d); w.aethrionSoftLogout(); return; }
      try { w.Parse.User.logOut().then(go, go); } catch (e) { go(); }
    };
  }
  function watch() {
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'visibilitychange'].forEach(function (ev) { w.addEventListener(ev, function () { if (!locked) stamp(); }, { passive: true, capture: true }); });
    try { lastSeen = Number(w.localStorage.getItem(KEY)) || 0; } catch (e) { }
    w.setInterval(function () { if (!locked && loggedIn() && idleMs() >= IDLE_LIMIT) lockUi(); }, 30000);
    if (loggedIn() && lastSeen && idleMs() >= IDLE_LIMIT) lockUi(); else stamp();
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch(); } catch (e) { }
  w.__aethrionSession = { idleMs: idleMs, limit: IDLE_LIMIT };
  function wrapErr(name, e) {
    var m = String((e && (e.message || e.error)) || e || '');
    if (/Invalid function/i.test(m)) {
      try { console.warn('[AETHRION] Sunucuda tanımsız fonksiyon:', name); } catch (_) { }
      var x = new Error(isStaff() ? 'Sunucu güncel değil: "' + name + '" Back4App\'e yüklenmemiş. back4app klasörünü yeniden yükle.' : 'Bu özellik şu an sunucuda yayında değil. Kısa süre sonra tekrar dene.');
      x.code = e && e.code; x.aethrionMissing = true; return x;
    }
    if (/Invalid session token|invalid session/i.test(m) || (e && e.code === 209)) {
      var s = new Error(idleMs() >= IDLE_LIMIT ? 'Oturumunuz kapandı. Çıkış yapıp tekrar girin.' : 'Bağlantı yenilenemedi. Birkaç saniye sonra tekrar dene.');
      s.code = 209; s.aethrionSession = idleMs() >= IDLE_LIMIT; return s;
    }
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
        var retried = false;
        function fail(e) {
          var m = String((e && (e.message || e.error)) || e || '');
          if (!retried && ((e && e.code === 209) || /invalid session/i.test(m)) && idleMs() < IDLE_LIMIT) {
            retried = true;
            var u; try { u = P.User.current(); } catch (x) { }
            var ref = u && u.fetch ? u.fetch().catch(function () { }) : Promise.resolve();
            return Promise.resolve(ref).then(function () { return orig.call(P.Cloud, name, params, options); }).then(ok, fail);
          }
          if (!done) { done = true; w.clearTimeout(t); reject(wrapErr(name, e)); }
        }
        function ok(r) { if (!done) { done = true; w.clearTimeout(t); resolve(r); } }
        Promise.resolve(p).then(ok, fail);
      });
    };
    wrapped.__ae = true; P.Cloud.run = wrapped; return true;
  }
  (function wait(n) { if (!patch() && n < 200) w.setTimeout(function () { wait(n + 1); }, 100); })(0);
})(window);
