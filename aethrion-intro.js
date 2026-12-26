/* AETHRION açılış / giriş sahnesi — video yok, yalnızca Canvas 2D. Dış kaynak kullanmaz. */
(function (w) {
  'use strict';
  var reduce = false;
  try { reduce = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  function mount(canvas, opts) {
    opts = opts || {};
    var ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) return { stop: function () {}, progress: function () {} };
    var accent = opts.accent || '#1fe0a1', raf = 0, alive = true, prog = 0;
    var pts = [], edges = [], N = 170, i, j;
    for (i = 0; i < N; i++) { // fibonacci küre
      var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    for (i = 0; i < N; i++) for (j = i + 1; j < N; j++) {
      var dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
      if (dx * dx + dy * dy + dz * dz < 0.17) edges.push([i, j]);
    }
    var W = 0, H = 0, dpr = 1;
    function size() {
      dpr = Math.min(2, w.devicePixelRatio || 1);
      W = canvas.clientWidth || w.innerWidth; H = canvas.clientHeight || w.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    size();
    function frame(t) {
      if (!alive) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.19 * (0.9 + 0.1 * Math.min(1, prog * 3));
      var a = reduce ? 0.6 : t / 2600, b = reduce ? 0.3 : t / 4100, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      var proj = new Array(N), k;
      for (k = 0; k < N; k++) {
        var p = pts[k], x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, y2 = p[1] * cb - z * sb, z2 = p[1] * sb + z * cb;
        var s = 1 / (1.9 - z2 * 0.5);
        proj[k] = [cx + x * R * s * 1.7, cy + y2 * R * s * 1.7, z2];
      }
      ctx.lineWidth = 1; ctx.strokeStyle = accent;
      for (k = 0; k < edges.length; k++) {
        var e = edges[k], A = proj[e[0]], B = proj[e[1]], d = (A[2] + B[2]) / 2;
        ctx.globalAlpha = 0.07 + 0.2 * (d + 1) / 2;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
      ctx.fillStyle = accent;
      for (k = 0; k < N; k++) {
        var P = proj[k]; ctx.globalAlpha = 0.25 + 0.6 * (P[2] + 1) / 2;
        ctx.fillRect(P[0] - 1.2, P[1] - 1.2, 2.4, 2.4);
      }
      // ilerleme halkası
      ctx.globalAlpha = 0.9; ctx.lineWidth = 2; ctx.beginPath();
      ctx.arc(cx, cy, R * 1.55, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); ctx.stroke();
      ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      if (!reduce) raf = w.requestAnimationFrame(frame);
    }
    function onResize() { size(); if (reduce) frame(0); }
    w.addEventListener('resize', onResize);
    raf = w.requestAnimationFrame(frame);
    return {
      progress: function (p) { prog = Math.max(0, Math.min(1, p)); if (reduce) frame(0); },
      stop: function () { alive = false; w.cancelAnimationFrame(raf); w.removeEventListener('resize', onResize); }
    };
  }
  w.AethrionIntro = { mount: mount, reduced: reduce };
})(window);
