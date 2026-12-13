/* AETHRION API anahtarı girişi: tüm giriş yapmış kullanıcılar (Ücretsiz/Pro/Takım/Beta/Yönetici) aynı Developer sayfasına gider.
   Eski "A27 modalı" yalnızca beta/özel kullanıcıda açılıyordu; limitleri sunucu belirler (Ücretsiz 2, Pro 20, Takım 100, özel roller sınırsız). */
(function (w) {
  'use strict';
  var URL_ = './aethrion-developer.html';
  function open() {
    var u = null; try { u = w.Parse && Parse.User && Parse.User.current && Parse.User.current(); } catch (_) {}
    if (!u) { try { w.showNotification && w.showNotification('API anahtarı almak için önce giriş yapın.', 'error'); } catch (_) {} if (typeof w.openLoginModal === 'function') { try { w.openLoginModal(); } catch (_) {} } return false; }
    w.location.href = URL_; return true;
  }
  function install() {
    ['openAethrionApiKeyGenerator', 'createAethrionApiKey', 'openA27ApiKeyGenerator', 'openV27ApiKeyGenerator', 'openApiKeyGenerator', 'openApiKeySelectionModal'].forEach(function (n) {
      if (n === 'openApiKeySelectionModal') return; /* kullanıcının kendi (harici) anahtar seçimi: dokunma */
      w[n] = open;
    });
  }
  install(); [500, 2000, 6000].forEach(function (t) { setTimeout(install, t); }); w.addEventListener('load', install);
  w.AethrionApiKeys = { open: open };
})(window);
