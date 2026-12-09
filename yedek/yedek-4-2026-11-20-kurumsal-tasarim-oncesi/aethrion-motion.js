/* AETHRION hareket katmanı: görünürlükte belirme, menü gölgesi, sayaç animasyonu. Hata olursa içerik her zaman görünür kalır. */
(function (w, d) {
  'use strict';
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ready(f) { if (d.readyState !== 'loading') f(); else d.addEventListener('DOMContentLoaded', f); }
  ready(function () {
    try {
      var nav = d.querySelector('nav');
      if (nav) { var onS = function () { nav.classList.toggle('b-scrolled', (w.scrollY || 0) > 8); }; w.addEventListener('scroll', onS, { passive: true }); onS(); }
      if (reduce || !('IntersectionObserver' in w)) return;
      var sel = '.feature-card,.section-header,.stats-bar,.stat-item,.product-card,.pricing-card,.model-card,.category-card';
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('b-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      var vh = w.innerHeight || 800;
      Array.prototype.forEach.call(d.querySelectorAll(sel), function (el, i) {
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) return;
        el.classList.add('b-reveal'); el.style.setProperty('--b-d', Math.min((i % 4) * 70, 210) + 'ms'); io.observe(el);
      });
      /* güvenlik: 6 sn içinde hâlâ gizli kalan öğe olmasın */
      w.setTimeout(function () { Array.prototype.forEach.call(d.querySelectorAll('.b-reveal:not(.b-in)'), function (el) { var r = el.getBoundingClientRect(); if (r.top < (w.innerHeight || 800) * 1.5) el.classList.add('b-in'); }); }, 6000);
    } catch (e) { /* hareket isteğe bağlı */ }
  });
})(window, document);
