/* AETHRION kurumsal sayfa sistemi v9: okuma çubuğu, yukarı dön, ekmek kırıntısı ve ortak kurumsal bağlantı şeridi. Veri/oturum koduna dokunmaz. */
(function (w, d) {
  'use strict';
  if (!d.body || !d.body.classList.contains('ae9')) return;
  var LINKS = [['./index.html', 'Ana Sayfa'], ['./api.html', 'API'], ['./dokumantasyon.html', 'Dokümantasyon'], ['./blog.html', 'Blog'], ['./hakkimizda.html', 'Hakkımızda'], ['./kariyer.html', 'Kariyer'], ['./iletisim.html', 'İletişim'], ['./legal.html', 'Politikalar'], ['./aethrion-status.html', 'Sistem Durumu']];
  function el(t, c, h) { var e = d.createElement(t); if (c) e.className = c; if (h != null) e.textContent = h; return e; }
  function init() {
    var bar = el('div', 'ae9-progress'); bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
    var top = el('button', 'ae9-top', '↑'); top.type = 'button'; top.setAttribute('aria-label', 'Sayfa başına dön');
    top.addEventListener('click', function () { w.scrollTo({ top: 0, behavior: 'smooth' }); }); d.body.appendChild(top);
    var tick = false;
    function upd() {
      tick = false; var h = d.documentElement, max = h.scrollHeight - w.innerHeight, y = w.pageYOffset || h.scrollTop || 0;
      bar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%'; top.classList.toggle('on', y > 600);
    }
    w.addEventListener('scroll', function () { if (!tick) { tick = true; w.requestAnimationFrame(upd); } }, { passive: true }); upd();
    if (!d.querySelector('.ae9-bar')) {
      var cur = (w.location.pathname.split('/').pop() || 'index.html'), s = el('div', 'ae9-bar');
      s.setAttribute('role', 'navigation'); s.setAttribute('aria-label', 'Kurumsal bağlantılar');
      LINKS.forEach(function (l) { if (l[0].replace('./', '') === cur) { var b = el('b', '', l[1]); b.style.color = '#fff'; s.appendChild(b); } else { var a = el('a', '', l[1]); a.href = l[0]; s.appendChild(a); } });
      var nav = d.querySelector('nav'); if (nav && nav.parentNode) nav.parentNode.insertBefore(s, nav.nextSibling); else d.body.insertBefore(s, d.body.firstChild);
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})(window, document);
