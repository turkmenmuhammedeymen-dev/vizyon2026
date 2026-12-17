/* AETHRION ULTRA: kaydırmayla ilerleyen sinematik 3B sahne (Canvas 2D, bağımlılık yok).
 * html[data-design="ultra"] iken çalışır. Tek sabit tuval tüm sayfanın arkasında; kamera sayfa kaydırıldıkça sahnede ileri uçar:
 * neon kuleler, lazer ışınları, kıvılcımlar, dönen çekirdek ve 12 düğümlü model takımyıldızı.
 * Karşılama (misafir) ana sayfada 3 perdelik "01 / 03" sahne bölümü eklenir. Giriş sonrası ve iç sayfalarda sahne arka plan olarak çalışır.
 * Güvenlik: yalnızca sabit metinler; kullanıcı verisi işlenmez. Erişilebilirlik: prefers-reduced-motion'da animasyon durur (tek kare). */
(function (w, d) {
  'use strict';
  if (w.__aethrionUltraEngine) return; w.__aethrionUltraEngine = true;
  var html = d.documentElement, cv = null, ctx = null, raf = 0, running = false, W = 0, H = 0, dpr = 1, F = 800;
  var reduce = false; try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
  var mobile = Math.min(w.innerWidth, w.innerHeight) < 700, SLICE = 170, NS = mobile ? 14 : 24, NP = mobile ? 50 : 130, LEN = SLICE * NS;
  var px = 0, py = 0, camXs = 0, camYs = 0, camZ = 0, stage = null, acts = [], actNow = -1, stageOn = false, t0 = w.performance.now(), last = 0;
  var C1 = [25, 230, 201], C2 = [255, 178, 71]; // birincil (turkuaz) ve vurgu (amber): AETHRION paleti
  function col(a, al) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + al + ')'; }
  function hx(h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h).trim()); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : null; }
  function readColors() { try { var cs = w.getComputedStyle(html), a = hx(cs.getPropertyValue('--ax-primary')), b = hx(cs.getPropertyValue('--ax-accent')); if (a) C1 = a; if (b) C2 = b; } catch (_) {} }
  function hash(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function resize() {
    if (!cv) return; dpr = Math.min(w.devicePixelRatio || 1, mobile ? 1 : 1.5); W = w.innerWidth; H = w.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); F = Math.max(H, W * .6) * .9; if (reduce) frame(0);
  }
  function P(x, y, z) { var dz = z - camZ; if (dz < 40) return null; var s = F / dz; return [W / 2 + (x - camXs) * s, H * .52 - (y - camYs) * s, s, dz]; }
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); for (var i = 0; i < pts.length; i++) { if (!pts[i]) return; if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); } ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function tower(i, side, tm) {
    var h1 = hash(i, side * 3 + 1), h2 = hash(i, side * 3 + 2), h3 = hash(i, side * 3 + 3);
    if (h1 < .18) return; var x = side * (230 + h1 * 260), wd = 70 + h2 * 130, ht = 260 + h3 * 760, z = i * SLICE + h2 * SLICE * .7, bd = 80 + h1 * 130, yb = -240, yt = yb + ht;
    var x0 = x - wd / 2, x1 = x + wd / 2, dz = z - camZ; if (dz < 60 || dz > LEN) return; var fog = clamp(1 - dz / LEN, 0, 1), acc = h3 > .8;
    var cc = acc ? C2 : C1, A = fog * fog;
    var f = [P(x0, yb, z), P(x1, yb, z), P(x1, yt, z), P(x0, yt, z)];
    var ix = side < 0 ? x1 : x0, s = [P(ix, yb, z), P(ix, yb, z + bd), P(ix, yt, z + bd), P(ix, yt, z)];
    poly(s, col(cc, .10 * A + .02), col(cc, .55 * A), 1); poly(f, col(cc, .16 * A + .03), col(cc, .95 * A), 1.3);
    if (f[0] && f[2] && A > .12) { // yuvalar ve devre çizgisi
      var fx = f[0][0], fy = f[2][1], fw = f[1][0] - f[0][0], fh = f[0][1] - f[2][1];
      ctx.fillStyle = 'rgba(0,6,5,' + (.75 * A) + ')'; for (var k = 0; k < 3; k++) { var yy = fy + fh * (.15 + k * .28 + h1 * .1); ctx.fillRect(fx + fw * .12, yy, fw * (.3 + hash(i, k + 9) * .5), Math.max(1.5, fh * .035)); }
      ctx.strokeStyle = col(cc, .8 * A); ctx.lineWidth = 1.1; ctx.beginPath(); var vx = fx + fw * (side < 0 ? .82 : .18); ctx.moveTo(vx, fy + fh * .08); ctx.lineTo(vx, fy + fh * (.5 + h2 * .4)); ctx.stroke();
    }
  }
  function floorGrid() {
    ctx.lineWidth = 1; var step = SLICE / 2, z0 = Math.floor(camZ / step) * step;
    for (var z = z0 + step; z < camZ + LEN; z += step) { var a = P(-900, -240, z), b = P(900, -240, z); if (!a || !b) continue; var al = clamp(1 - (z - camZ) / LEN, 0, 1); ctx.strokeStyle = col(C1, .22 * al * al); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    for (var x = -900; x <= 900; x += 150) { var n = P(x, -240, camZ + 60), f = P(x, -240, camZ + LEN); if (!n || !f) continue; ctx.strokeStyle = col(C1, .14); ctx.beginPath(); ctx.moveTo(n[0], n[1]); ctx.lineTo(f[0], f[1]); ctx.stroke(); }
  }
  function lasers(tm) {
    var j0 = Math.floor(camZ / (SLICE * 4)); for (var j = j0; j < j0 + 7; j++) {
      var z = j * SLICE * 4 + 300 + hash(j, 4) * 200, dz = z - camZ; if (dz < 80 || dz > LEN) continue; var al = clamp(1 - dz / LEN, 0, 1), sw = Math.sin(tm * .0006 + j) * 120;
      var a = P(-800 + sw, -200 + hash(j, 5) * 500, z), b = P(800 - sw, -100 + hash(j, 6) * 700, z); if (!a || !b) continue;
      ctx.lineCap = 'round'; ctx.strokeStyle = col(C2, .16 * al); ctx.lineWidth = 12 * a[2] + 2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = col([255, 236, 200], .9 * al); ctx.lineWidth = Math.max(1, 2.6 * a[2]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
  function sparks(tm) {
    for (var i = 0; i < NP; i++) {
      var z = camZ + ((hash(i, 7) * LEN * 1.2 - camZ * .35 - tm * .02 * (.4 + hash(i, 8))) % LEN + LEN) % LEN, x = (hash(i, 1) - .5) * 1500, y = -240 + hash(i, 2) * 900, p = P(x, y, z); if (!p) continue;
      var al = clamp(1 - p[3] / LEN, 0, 1) * (.5 + .5 * Math.sin(tm * .004 + i)), r = Math.max(.6, 3.2 * p[2]);
      ctx.fillStyle = col(i % 5 === 0 ? C2 : [200, 255, 245], al); ctx.fillRect(p[0] - r / 2, p[1] - r / 2, r, r);
    }
  }
  var voxels = []; for (var q = 0; q < 34; q++) voxels.push([q / 34 * Math.PI * 2, hash(q, 11)]);
  function core(tm) {
    var cz = 620, p0 = P(0, 140, cz); if (!p0) return; var al = clamp(1 - (cz - camZ) / (LEN * .8), 0, 1); if (al <= 0) return;
    var g = ctx.createRadialGradient(p0[0], p0[1], 0, p0[0], p0[1], 340 * p0[2]); g.addColorStop(0, col(C1, .55 * al)); g.addColorStop(.4, col(C1, .14 * al)); g.addColorStop(1, col(C1, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < voxels.length; i++) {
      var a = voxels[i][0] + tm * .0005, r = 150 + voxels[i][1] * 110, p = P(Math.cos(a) * r, 140 + Math.sin(a * 2 + tm * .0009) * 70, cz + Math.sin(a) * r * .8); if (!p) continue;
      var s = Math.max(1.5, (16 + voxels[i][1] * 18) * p[2]); ctx.fillStyle = col(i % 4 === 0 ? C2 : C1, .85 * al); ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); ctx.strokeStyle = col([220, 255, 250], .5 * al); ctx.lineWidth = 1; ctx.strokeRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }
  }
  function constellation(tm) { // 12 model düğümü
    var cz = 2500, p0 = P(0, 160, cz); if (!p0) return; var dz = cz - camZ, al = clamp(1 - dz / (LEN * 1.1), 0, 1); if (al <= 0) return;
    var g = ctx.createRadialGradient(p0[0], p0[1], 0, p0[0], p0[1], 420 * p0[2]); g.addColorStop(0, col(C2, .28 * al)); g.addColorStop(1, col(C2, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var pts = []; for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 + tm * .00025, r = 260, p = P(Math.cos(a) * r, 160 + Math.sin(a) * r * .55, cz + Math.sin(a) * 90); pts.push(p); }
    ctx.strokeStyle = col(C1, .35 * al); ctx.lineWidth = 1; ctx.beginPath(); pts.forEach(function (p, i) { if (!p) return; var q2 = pts[(i + 4) % 12]; if (q2) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q2[0], q2[1]); } }); ctx.stroke();
    pts.forEach(function (p, i) { if (!p) return; var rr = Math.max(2.2, 14 * p[2]); var gg = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr * 3); gg.addColorStop(0, col(i === 11 ? C2 : [210, 255, 248], .95 * al)); gg.addColorStop(.35, col(i === 11 ? C2 : C1, .5 * al)); gg.addColorStop(1, col(C1, 0)); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p[0], p[1], rr * 3, 0, 7); ctx.fill(); });
  }
  function frame(tm) {
    if (!ctx) return; ctx.globalCompositeOperation = 'source-over';
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#010605'); bg.addColorStop(.55, '#03100d'); bg.addColorStop(1, '#021612'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var vg = ctx.createRadialGradient(W / 2, H * .52, 0, W / 2, H * .52, Math.max(W, H) * .6); vg.addColorStop(0, col(C1, .14)); vg.addColorStop(1, col(C1, 0)); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    var sy = w.pageYOffset || 0; camZ = sy * 1.15 + (reduce ? 0 : tm * .012); camXs += ((Math.sin(tm * .0003) * 55 + px * 90) - camXs) * .05; camYs += ((py * -50 + Math.cos(tm * .00025) * 20) - camYs) * .05;
    var i0 = Math.floor(camZ / SLICE); ctx.globalCompositeOperation = 'lighter';
    floorGrid(); core(tm); constellation(tm);
    for (var i = i0 + NS; i >= i0; i--) { tower(i, -1, tm); tower(i, 1, tm); }
    lasers(tm); sparks(tm); ctx.globalCompositeOperation = 'source-over';
    var vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .8); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.65)'); ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  }
  function loop(t) {
    if (!running) return; raf = w.requestAnimationFrame(loop); if (t - last < (mobile ? 33 : 16)) return; last = t; frame(t - t0); updateStage();
  }
  /* ---------- karşılama sahnesi (misafir ana sayfa) ---------- */
  var ACTS = [
    { k: '> AETHRION · 12 ÜYELİ YAPAY ZEKÂ AİLESİ', h: ['12 ÜYELİ', 'AETHRION'], p: 'Kod yaz, veri analiz et, sohbet et, 3B ve görsel üret. Hepsi tek çatı altında.' },
    { k: '> KENDİ MODELLERİMİZ', h: ['TEK ÇEKİRDEK', 'SIFIR BAĞIMLILIK'], p: 'Harici API\'ye bağlı olmayan, baştan sona özel kodlanan model ailesi. Geliştirme aşamasında; çok yakında.' },
    { k: '> ÇOK YAKINDA', h: ['GELECEĞİ', 'BİRLİKTE KURALIM'], p: 'Hesabını şimdi aç; model ailesi hazır olduğunda ilk sen kullan.', cta: true }
  ];
  function buildStage() {
    if (stage || !d.getElementById('mainSite') || !d.querySelector('section.hero')) return;
    var s = d.createElement('section'); s.id = 'aeUltraStage'; s.className = 'aeu-stage'; s.setAttribute('aria-label', 'AETHRION tanıtım sahnesi');
    var st = d.createElement('div'); st.className = 'aeu-sticky';
    ACTS.forEach(function (a, i) {
      var b = d.createElement('div'); b.className = 'aeu-act'; var kk = d.createElement('p'); kk.className = 'aeu-kick'; kk.textContent = a.k;
      var hh = d.createElement(i === 0 ? 'h1' : 'h2'); hh.className = 'aeu-h'; a.h.forEach(function (ln, j) { var sp = d.createElement('span'); sp.textContent = ln; if (j) sp.className = 'o'; hh.appendChild(sp); });
      var pp = d.createElement('p'); pp.className = 'aeu-p'; pp.textContent = a.p; b.append(kk, hh, pp);
      if (a.cta) {
        var r = d.createElement('div'); r.className = 'aeu-cta';
        var b1 = d.createElement('button'); b1.type = 'button'; b1.className = 'aeu-btn primary'; b1.textContent = 'Ücretsiz Başla'; b1.addEventListener('click', function () { try { if (typeof w.openModal === 'function') w.openModal('register'); } catch (_) {} });
        var b2 = d.createElement('button'); b2.type = 'button'; b2.className = 'aeu-btn'; b2.textContent = 'Modelleri keşfet'; b2.addEventListener('click', function () { var t = d.getElementById('ai'); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
        r.append(b1, b2); b.appendChild(r);
      }
      st.appendChild(b); acts.push(b);
    });
    var ct = d.createElement('div'); ct.className = 'aeu-count'; ct.setAttribute('aria-hidden', 'true'); ct.innerHTML = '<b>01</b> / 03';
    var ly = d.createElement('div'); ly.className = 'aeu-layers'; ly.setAttribute('aria-hidden', 'true'); ly.innerHTML = '<i></i><i></i><i></i>';
    var cue = d.createElement('div'); cue.className = 'aeu-cue'; cue.setAttribute('aria-hidden', 'true'); cue.textContent = 'KAYDIR';
    var lc = d.createElement('div'); lc.className = 'aeu-launch'; lc.setAttribute('data-launch-countdown', ''); lc.setAttribute('data-variant', 'bar'); lc.setAttribute('data-brand', 'AETHRION'); lc.setAttribute('data-accent', '#19e6c9');
    st.append(ct, ly, cue, lc); s.appendChild(st); if (w.AethrionLaunch) w.AethrionLaunch.mount(lc); var ms = d.getElementById('mainSite'); ms.insertBefore(s, ms.firstChild); stage = s; html.classList.add('aeu-has-stage');
  }
  function destroyStage() { if (stage) { stage.remove(); stage = null; acts = []; actNow = -1; html.classList.remove('aeu-has-stage'); } }
  function guest() { var b = d.body; return !!b && !b.classList.contains('logged-in-user') && !b.classList.contains('ae-shell-on'); }
  function updateStage() {
    if (running && guest()) buildStage(); else if (stage && !guest()) destroyStage();
    if (!stage) { if (cv) cv.style.opacity = '.55'; return; }
    var r = stage.getBoundingClientRect(), span = Math.max(1, r.height - w.innerHeight), p = clamp(-r.top / span, 0, .9999), idx = Math.min(2, Math.floor(p * 3)), inStage = r.bottom > w.innerHeight * .4;
    if (idx !== actNow) { actNow = idx; acts.forEach(function (a, i) { a.classList.toggle('on', i === idx); }); var c = stage.querySelector('.aeu-count b'); if (c) c.textContent = '0' + (idx + 1); stage.querySelectorAll('.aeu-layers i').forEach(function (l, i) { l.classList.toggle('on', i === idx); }); }
    stage.classList.toggle('fix', r.top <= 0 && r.bottom > w.innerHeight); stage.classList.toggle('end', r.bottom <= w.innerHeight); stage.classList.toggle('past', !inStage); if (cv) cv.style.opacity = inStage ? '1' : '.55';
  }
  /* ---------- yaşam döngüsü ---------- */
  function onMove(e) { px = (e.clientX / w.innerWidth - .5) * 2; py = (e.clientY / w.innerHeight - .5) * 2; }
  function start() {
    if (running) return; readColors();
    if (!cv) { cv = d.createElement('canvas'); cv.id = 'aeUltraBg'; cv.setAttribute('aria-hidden', 'true'); ctx = cv.getContext('2d'); d.body.insertBefore(cv, d.body.firstChild); }
    cv.style.display = 'block'; running = true; resize(); updateStage();
    if (reduce) { frame(0); updateStage(); return; } raf = w.requestAnimationFrame(loop);
  }
  function stop() { running = false; w.cancelAnimationFrame(raf); if (cv) cv.style.display = 'none'; destroyStage(); }
  function check() { if (html.getAttribute('data-design') === 'ultra') { if (d.body) start(); } else stop(); }
  w.addEventListener('aethrion:design', check); w.addEventListener('resize', function () { mobile = Math.min(w.innerWidth, w.innerHeight) < 700; resize(); updateStage(); }, { passive: true });
  w.addEventListener('pointermove', onMove, { passive: true }); w.addEventListener('scroll', function () { if (running && reduce) { frame(0); updateStage(); } }, { passive: true });
  d.addEventListener('visibilitychange', function () { if (d.hidden) { running = false; w.cancelAnimationFrame(raf); } else if (html.getAttribute('data-design') === 'ultra' && cv) { running = true; raf = w.requestAnimationFrame(loop); } });
  try { new MutationObserver(function () { if (running) updateStage(); }).observe(d.body || html, { attributes: true, attributeFilter: ['class'] }); } catch (_) {}
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', check); else check();
  w.AethrionUltra = { start: start, stop: stop, frame: function () { frame(w.performance.now() - t0); } };
})(window, document);
