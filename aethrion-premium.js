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



    // —— Sinematik hero: yıldız ağı, fare ile eğilme, kayan şerit, ışık takipli kartlar ——
    (function cinematic() {
      var hero = d.querySelector('section.hero'); if (!hero) return;
      hero.classList.add('ae-keep');
      var small = w.innerWidth < 700, still = w.matchMedia && w.matchMedia('(prefers-reduced-motion:reduce)').matches;
      var cv = d.createElement('canvas'); cv.id = 'aePremCanvas'; cv.setAttribute('aria-hidden', 'true'); hero.insertBefore(cv, hero.firstChild);
      var ctx = cv.getContext && cv.getContext('2d'); var run = true, pts = [], W = 0, Hh = 0, mx = -999, my = -999;
      function size() { var r = hero.getBoundingClientRect(), dpr = Math.min(2, w.devicePixelRatio || 1); W = r.width; Hh = r.height; cv.width = W * dpr; cv.height = Hh * dpr; if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0); var n = Math.round(Math.min(90, W * Hh / (small ? 14000 : 11000))); pts = []; for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * Hh, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .6, g: Math.random() < .18 }); }
      function frame() {
        if (!run) return; ctx.clearRect(0, 0, W, Hh);
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i]; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > Hh) p.vy *= -1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = p.g ? 'rgba(241,210,122,.95)' : 'rgba(180,205,255,.8)'; ctx.fill();
          for (var j = i + 1; j < pts.length; j++) { var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, dd = dx * dx + dy * dy; if (dd < 14400) { ctx.strokeStyle = 'rgba(150,185,255,' + (0.22 * (1 - dd / 14400)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }
          var mdx = p.x - mx, mdy = p.y - my, md = mdx * mdx + mdy * mdy; if (md < 19600) { ctx.strokeStyle = 'rgba(241,210,122,' + (0.5 * (1 - md / 19600)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke(); }
        }
        w.requestAnimationFrame(frame);
      }
      if (ctx) {
        size(); w.addEventListener('resize', size, { passive: true });
        if (!still) { if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !run) { run = true; frame(); } run = v; }, { threshold: 0 }).observe(hero); frame(); }
        else { run = false; for (var k = 0; k < pts.length; k++) { ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, pts[k].r, 0, 6.283); ctx.fillStyle = 'rgba(180,205,255,.7)'; ctx.fill(); } }
      }
      hero.addEventListener('mousemove', function (e) { var r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
        var v = hero.querySelector('.hero-visual'); if (v && !still && w.innerWidth > 900) { var vr = v.getBoundingClientRect(), cx = (e.clientX - vr.left) / vr.width - .5, cy = (e.clientY - vr.top) / vr.height - .5; if (Math.abs(cx) < 1.2 && Math.abs(cy) < 1.2) v.style.transform = 'perspective(1100px) rotateY(' + (cx * 9).toFixed(2) + 'deg) rotateX(' + (-cy * 9).toFixed(2) + 'deg)'; } }, { passive: true });
      hero.addEventListener('mouseleave', function () { mx = my = -999; var v = hero.querySelector('.hero-visual'); if (v) v.style.transform = ''; });
      if (!d.getElementById('aePremTicker')) {
        var words = ['Kodlama', 'Analiz', 'Gelişmiş Sohbet', '3D Oluşturma', 'Görsel Oluşturma', 'Sesli Asistan', 'AETHRION API', 'Agents', 'Coach', 'Takım Çalışması', 'Dosya Analizi', '100+ Dil'];
        var t = d.createElement('div'); t.id = 'aePremTicker'; t.className = 'ae-keep'; t.setAttribute('aria-hidden', 'true');
        var row = words.concat(words).map(function (x) { return '<span>' + x + '</span>'; }).join('');
        t.innerHTML = '<div class="pt-track">' + row + '</div>'; hero.parentNode.insertBefore(t, hero.nextSibling);
      }
      d.addEventListener('mousemove', function (e) { var c = e.target && e.target.closest && e.target.closest('.feature-card,.category-card,.price-card'); if (!c) return; var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
    })();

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
