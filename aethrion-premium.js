/* AETHRION premium katman: kaydırma çizgisi, menü gölgesi, görünürken beliren kartlar. Hata olursa sessizce devre dışı kalır. */
(function (w, d) {
  'use strict';
  if (w.__aePremium) return; w.__aePremium = true;
  try {
    var H = d.documentElement;
    var bar = d.createElement('div'); bar.id = 'aePremProgress'; bar.setAttribute('aria-hidden', 'true'); d.body ? d.body.appendChild(bar) : d.addEventListener('DOMContentLoaded', function () { d.body.appendChild(bar); });
    var tick = false;
    function onScroll() {
      if (tick) return; tick = true;
      w.requestAnimationFrame(function () {
        tick = false;
        var max = Math.max(1, H.scrollHeight - w.innerHeight), y = w.pageYOffset || H.scrollTop || 0;
        bar.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';
        H.classList.toggle('ae-scrolled', y > 24);
      });
    }
    w.addEventListener('scroll', onScroll, { passive: true }); onScroll();


    var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!('IntersectionObserver' in w) || reduce) return;
    var SEL = '.feature-card,.category-card,.price-card,.model-tile,.section-title,.code,.ae-welcome-tour,.hero-visual-card';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ae-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    function arm(root) {
      var list = (root || d).querySelectorAll(SEL), n = 0;
      Array.prototype.forEach.call(list, function (el) {
        if (el.__aeRv || el.closest('#dashboardArea,#aeWorkspaceSidebar,.ae-keep')) return;
        el.__aeRv = true; el.classList.add('ae-rv'); el.style.setProperty('--rv-d', ((n++ % 4) * 70) + 'ms'); io.observe(el);
      });
    }
    H.classList.add('ae-reveal-on');
    arm();
    // Güvenlik: 4 sn sonra hâlâ görünmeyen (ör. gizli bölümdeki) öğeleri açığa çıkar; içerik asla kaybolmaz.
    w.setTimeout(function () { Array.prototype.forEach.call(d.querySelectorAll('.ae-rv:not(.ae-in)'), function (el) { var r = el.getBoundingClientRect(); if (r.top < w.innerHeight * 1.2) el.classList.add('ae-in'); }); }, 4000);
    var mo = new MutationObserver(function () { w.clearTimeout(mo.t); mo.t = w.setTimeout(function () { arm(); }, 200); });
    mo.observe(d.body, { childList: true, subtree: true });
  } catch (e) { try { d.documentElement.classList.remove('ae-reveal-on'); } catch (_) { } }
})(window, document);
