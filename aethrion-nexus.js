/* AETHRION NEXUS: holographic particle network, scroll progress, reveal and card tilt. No network, no dependencies. */
(function (w, d) {
  'use strict';
  if (w.__aethrionNexus) return; w.__aethrionNexus = true;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function start() {
    if (!d.body) return;
    var floor = d.createElement('div'); floor.className = 'nexus-floor'; floor.setAttribute('aria-hidden', 'true'); d.body.appendChild(floor);
    var bar = d.createElement('div'); bar.className = 'nexus-progress'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar);
    var cv = d.createElement('canvas'); cv.id = 'nexusCanvas'; cv.setAttribute('aria-hidden', 'true'); d.body.appendChild(cv);
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var W = 0, H = 0, dpr = Math.min(w.devicePixelRatio || 1, 2), pts = [], mx = 0, my = 0, running = true;
    function size() { W = cv.width = Math.floor(w.innerWidth * dpr); H = cv.height = Math.floor(w.innerHeight * dpr); cv.style.width = w.innerWidth + 'px'; cv.style.height = w.innerHeight + 'px';
      var n = Math.min(110, Math.floor(w.innerWidth * w.innerHeight / 14000)); pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25 * dpr, vy: (Math.random() - .5) * .25 * dpr, r: (Math.random() * 1.4 + .4) * dpr, z: Math.random() * .8 + .2, k: Math.random() < .25 }); }
    function frame() {
      if (!running) return;
      var dark = true, col = getComputedStyle(d.documentElement).getPropertyValue('--nx-dot').trim().replace(/'/g,'') || '82,229,255', isLight = d.documentElement.getAttribute('data-ae-theme') === 'light';
      ctx.clearRect(0, 0, W, H);
      {
        var link = 150 * dpr, i, j, p, q, dx, dy, dist;
        var c1 = dark ? '82,229,255' : '35,110,255', c2 = dark ? '164,120,255' : '140,80,255', ln = dark ? '111,139,255,' : '60,100,255,', la = dark ? .22 : .26;
        for (i = 0; i < pts.length; i++) { p = pts[i]; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
          var ox = (mx - .5) * 30 * p.z * dpr, oy = (my - .5) * 30 * p.z * dpr; p._x = p.x + ox; p._y = p.y + oy;
          ctx.beginPath(); ctx.fillStyle = 'rgba(' + (p.k ? c2 : c1) + ',' + (.35 + p.z * .5) + ')'; ctx.arc(p._x, p._y, p.r, 0, 6.283); ctx.fill(); }
        for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) { p = pts[i]; q = pts[j]; dx = p._x - q._x; dy = p._y - q._y; dist = dx * dx + dy * dy;
          if (dist < link * link) { ctx.strokeStyle = 'rgba(' + ln + (la * (1 - Math.sqrt(dist) / link)) + ')'; ctx.lineWidth = dpr * .7; ctx.beginPath(); ctx.moveTo(p._x, p._y); ctx.lineTo(q._x, q._y); ctx.stroke(); } }
      }
      w.requestAnimationFrame(frame);
    }
    size(); w.addEventListener('resize', size);
    w.addEventListener('pointermove', function (e) { mx = e.clientX / w.innerWidth; my = e.clientY / w.innerHeight; }, { passive: true });
    d.addEventListener('visibilitychange', function () { var v = !d.hidden; if (v && !running) { running = true; frame(); } running = v; });
    if (reduce) { frame = (function (f) { return function () { f(); running = false; }; })(frame); }
    frame();
    function prog() { var h = d.documentElement.scrollHeight - w.innerHeight; bar.style.width = (h > 0 ? Math.min(100, w.scrollY / h * 100) : 0) + '%'; }
    w.addEventListener('scroll', prog, { passive: true }); prog();
    if (!reduce) {
      var targets = d.querySelectorAll('.features .feature-card, .features h2, .category-section h2, .pricing .price-card, .ai-section > *, .ae-welcome-tour');
      if ('IntersectionObserver' in w) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('nx-in'); io.unobserve(e.target); } }); }, { threshold: .08, rootMargin: '0px 0px -5% 0px' });
        targets.forEach(function (t, i) { if (t.getBoundingClientRect().top < w.innerHeight) return; t.classList.add('nx-reveal'); t.style.transitionDelay = (i % 6) * 50 + 'ms'; io.observe(t); });
      }
      d.addEventListener('pointermove', function (e) {
        var c = e.target.closest && e.target.closest('.feature-card,.hero-visual-card,.price-card'); if (!c) return;
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(700px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) translateY(-3px)';
      }, { passive: true });
      d.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest('.feature-card,.hero-visual-card,.price-card'); if (c) c.style.transform = ''; }, { passive: true });
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})(window, document);
