/* PWA: service worker kaydı ve yükleme istemi. Giriş/intro videolarına dokunmaz. */
(function (w) {
  'use strict';
  w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); w.__aePwaPrompt = e; });
  w.addEventListener('appinstalled', function () { w.__aePwaPrompt = null; });
  if ('serviceWorker' in w.navigator && (w.location.protocol === 'https:' || w.location.hostname === 'localhost')) {
    w.addEventListener('load', function () { w.navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { /* kayıt başarısızsa site normal çalışır */ }); });
  }
})(window);
