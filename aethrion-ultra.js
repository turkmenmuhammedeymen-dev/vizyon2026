/* ULTRA v2: kaydırmayla ilerleyen sinematik 3B sahne (Canvas 2D, bağımlılık yok). EMSYLLIS ailesinin tüm siteleri için ortak motor.
 * html[data-design="ultra"] iken çalışır. Marka ayarı: window.ULTRA_CFG (yoksa AETHRION varsayılanları).
 * Sahne: ufukta parlayan zemin, dolu ve ışıklı monolit kuleler, kalın lazer, dönen madalyon çekirdek ve yörünge kıvılcımları.
 * Güvenlik: yalnızca sabit metinler; kullanıcı verisi işlenmez. Erişilebilirlik: prefers-reduced-motion'da animasyon durur (tek kare). */
(function (w, d) {
  'use strict';
  if (w.__ultraEngine) return; w.__ultraEngine = true;
  var DEF = {
    brand: 'AETHRION', glyph: 'A', c1: '#19e6c9', c2: '#ffb247', hero: 'section.hero', host: '#mainSite', label: 'AETHRION tanıtım sahnesi',
    acts: [
      { k: '> AETHRION · 12 ÜYELİ YAPAY ZEKÂ AİLESİ', h: ['12 ÜYELİ', 'AETHRION'], p: 'Kod yaz, veri analiz et, sohbet et, 3B ve görsel üret. Hepsi tek çatı altında.' },
      { k: '> KENDİ MODELLERİMİZ', h: ['TEK ÇEKİRDEK', 'SIFIR BAĞIMLILIK'], p: 'Harici API\'ye bağlı olmayan, baştan sona özel kodlanan model ailesi. Geliştirme aşamasında; çok yakında.' },
      { k: '> ÇOK YAKINDA', h: ['GELECEĞİ', 'BİRLİKTE KURALIM'], p: 'Hesabını şimdi aç; model ailesi hazır olduğunda ilk sen kullan.', cta: true }
    ],
    cta1: 'Ücretsiz Başla', cta2: 'Modelleri keşfet', cue: 'KAYDIR',
    onCta1: function () { try { if (typeof w.openAuthModal === 'function') w.openAuthModal('register'); else if (typeof w.showAuth === 'function') w.showAuth('register'); } catch (_) {} },
    onCta2: function () { var t = d.getElementById('ai-models') || d.getElementById('features'); if (t) t.scrollIntoView({ behavior: 'smooth' }); },
    guest: function () { var b = d.body; return !!b && !b.classList.contains('logged-in-user') && !b.classList.contains('ae-shell-on'); },
    ok: function () { return !!d.querySelector('section.hero'); }
  };
  var CFG = {}; var U = w.ULTRA_CFG || {}; for (var k0 in DEF) CFG[k0] = U[k0] != null ? U[k0] : DEF[k0];
  var html = d.documentElement, cv = null, ctx = null, raf = 0, running = false, W = 0, H = 0, dpr = 1, F = 800;
  var reduce = false; try { reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
  var mobile = Math.min(w.innerWidth, w.innerHeight) < 700, SLICE = 190, NS = mobile ? 13 : 22, NP = mobile ? 60 : 150, LEN = SLICE * NS;
  var px = 0, py = 0, camXs = 0, camYs = 0, camZ = 0, stage = null, hero = null, acts = [], actNow = -1, t0 = w.performance.now(), last = 0;
  function hx(h) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h).trim()); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : null; }
  var C1 = hx(CFG.c1), C2 = hx(CFG.c2), HI = [255, 255, 255];
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function col(a, al) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + (al < 0 ? 0 : al > 1 ? 1 : al) + ')'; }
  function readColors() { try { var cs = w.getComputedStyle(html), a = hx(cs.getPropertyValue('--ax-primary')), b = hx(cs.getPropertyValue('--ax-accent')); if (a) C1 = a; if (b) C2 = b; } catch (_) {} }
  function hash(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function resize() {
    if (!cv) return; dpr = Math.min(w.devicePixelRatio || 1, mobile ? 1 : 1.5); W = w.innerWidth; H = w.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); F = Math.max(H, W * .55) * 1.05;
  }
  var HOR = .46; // ufuk çizgisi (ekran yüksekliği oranı)
  function P(x, y, z) { var dz = z - camZ; if (dz < 40) return null; var s = F / dz; return [W / 2 + (x - camXs) * s, H * HOR - (y - camYs) * s, s, dz]; }
  function quad(a, b, c, e, fill) { if (!a || !b || !c || !e) return; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function edge(a, b, stroke, lw) { if (!a || !b) return; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  function tower(i, side, tm) {
    var h1 = hash(i, side * 3 + 1), h2 = hash(i, side * 3 + 2), h3 = hash(i, side * 3 + 3);
    if (h1 < .1) return;
    var x = side * (300 + h1 * 380), wd = 90 + h2 * 150, ht = 520 + h3 * 1500, z = i * SLICE + h2 * SLICE * .6, bd = 120 + h1 * 160, yb = -260, yt = yb + ht;
    var x0 = x - wd / 2, x1 = x + wd / 2, dz = z - camZ; if (dz < 70 || dz > LEN) return;
    var fog = clamp(1 - dz / LEN, 0, 1), A = Math.pow(fog, 1.25) * clamp((dz - 70) / 380, 0, 1) * .8, acc = h3 > .78, cc = acc ? C2 : C1, hi = mix(cc, HI, .5);
    var f0 = P(x0, yb, z), f1 = P(x1, yb, z), f2 = P(x1, yt, z), f3 = P(x0, yt, z);
    var ix = side < 0 ? x1 : x0, s0 = P(ix, yb, z), s1 = P(ix, yb, z + bd), s2 = P(ix, yt, z + bd), s3 = P(ix, yt, z);
    if (s0 && s2) { var gs = ctx.createLinearGradient(0, s2[1], 0, s0[1]); gs.addColorStop(0, col(cc, .3 * A)); gs.addColorStop(1, col(cc, .04 * A)); quad(s0, s1, s2, s3, gs); }
    if (f0 && f2) {
      var gf = ctx.createLinearGradient(0, f2[1], 0, f0[1]); gf.addColorStop(0, col(mix(cc, HI, .2), .55 * A)); gf.addColorStop(.5, col(cc, .26 * A)); gf.addColorStop(1, col(mix(cc, [0, 0, 0], .6), .1 * A));
      quad(f0, f1, f2, f3, gf);
      var fx = f0[0], fy = f2[1], fw = f1[0] - f0[0], fh = f0[1] - f2[1];
      if (A > .1 && fw > 6) {
        ctx.fillStyle = col(HI, .6 * A); for (var r = 0; r < 9; r++) { if (hash(i * 9 + r, 21 + side) < .45) continue; var yy = fy + fh * (.06 + r * .105), ww = fw * (.18 + hash(i + r, 22) * .5); ctx.fillRect(fx + fw * .12 + hash(i + r, 23) * fw * .3, yy, ww, Math.max(1.5, fh * .018)); }
        ctx.fillStyle = col(hi, .6 * A); var vx = fx + fw * (side < 0 ? .86 : .1); ctx.fillRect(vx, fy + fh * .04, Math.max(1.5, fw * .035), fh * .9);
        var band = fy + fh * (.3 + h1 * .3); ctx.fillStyle = col(C2, .55 * A); ctx.fillRect(fx, band, fw, Math.max(2, fh * .012));
      }
      var cap = ctx.createLinearGradient(0, f2[1] - 30, 0, f2[1] + 10); cap.addColorStop(0, col(hi, 0)); cap.addColorStop(1, col(hi, .8 * A)); ctx.fillStyle = cap; ctx.fillRect(f3[0], f2[1] - 30, f2[0] - f3[0], 40);
    }
    var lw = Math.max(1, Math.min(3, 1.2 * (f0 ? f0[2] : 1) * 6));
    edge(f0, f3, col(hi, .95 * A), lw); edge(f1, f2, col(hi, .95 * A), lw); edge(f3, f2, col(hi, .9 * A), lw * .8); edge(s3, s2, col(hi, .55 * A), lw * .6);
  }
  function floor(tm) {
    var hy = H * HOR, g = ctx.createLinearGradient(0, hy - 40, 0, H); g.addColorStop(0, col(C1, .12)); g.addColorStop(.3, col(C1, .035)); g.addColorStop(1, col(C1, .01)); ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy);
    var hz = ctx.createRadialGradient(W / 2, hy, 0, W / 2, hy, W * .7); hz.addColorStop(0, col(mix(C1, HI, .3), .2)); hz.addColorStop(.35, col(C1, .05)); hz.addColorStop(1, col(C1, 0)); ctx.fillStyle = hz; ctx.fillRect(0, hy - H * .3, W, H * .6);
    ctx.lineWidth = 1; var step = SLICE / 2, z0 = Math.floor(camZ / step) * step;
    for (var z = z0 + step; z < camZ + LEN; z += step) { var a = P(-1400, -260, z), b = P(1400, -260, z); if (!a || !b) continue; var al = clamp(1 - (z - camZ) / LEN, 0, 1); ctx.strokeStyle = col(mix(C1, HI, .3), .06 + .24 * al * al); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    for (var x = -1400; x <= 1400; x += 140) { var n = P(x, -260, camZ + 60), f = P(x, -260, camZ + LEN); if (!n || !f) continue; ctx.strokeStyle = col(C1, .22); ctx.beginPath(); ctx.moveTo(n[0], n[1]); ctx.lineTo(f[0], f[1]); ctx.stroke(); }
  }
  function lasers(tm) {
    var j0 = Math.floor(camZ / (SLICE * 3)); for (var j = j0; j < j0 + 7; j++) {
      var z = j * SLICE * 3 + 260 + hash(j, 4) * 260, dz = z - camZ; if (dz < 80 || dz > LEN) continue; var al = clamp(1 - dz / LEN, 0, 1), sw = Math.sin(tm * .0007 + j) * 140;
      var a = P(-950 + sw, -200 + hash(j, 5) * 620, z), b = P(950 - sw, -60 + hash(j, 6) * 820, z); if (!a || !b) continue;
      ctx.lineCap = 'round'; ctx.strokeStyle = col(C2, .14 * al); ctx.lineWidth = 16 * a[2] + 3; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = col(mix(C2, HI, .6), .98 * al); ctx.lineWidth = Math.max(1.5, 3.4 * a[2]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
  function sparks(tm) {
    for (var i = 0; i < NP; i++) {
      var z = camZ + ((hash(i, 7) * LEN * 1.2 - camZ * .35 - tm * .02 * (.4 + hash(i, 8))) % LEN + LEN) % LEN, x = (hash(i, 1) - .5) * 1700, y = -260 + hash(i, 2) * 1000, p = P(x, y, z); if (!p) continue;
      var al = clamp(1 - p[3] / LEN, 0, 1) * (.55 + .45 * Math.sin(tm * .004 + i)), r = clamp(4 * p[2], .8, 5); ctx.fillStyle = col(i % 5 === 0 ? C2 : mix(C1, HI, .7), al); ctx.fillRect(p[0] - r / 2, p[1] - r / 2, r, r);
    }
  }
  var ORB = []; for (var q = 0; q < 46; q++) ORB.push([q / 46 * Math.PI * 2, hash(q, 11), q % 2]);
  function core(tm) {
    var cz = 900, cy = 150, p0 = P(0, cy, cz); if (!p0) return; var al = clamp(1 - (cz - camZ) / (LEN * .85), 0, 1); if (al <= 0) return;
    var R = 135 * p0[2], g = ctx.createRadialGradient(p0[0], p0[1], 0, p0[0], p0[1], R * 4.2); g.addColorStop(0, col(mix(C1, HI, .3), .3 * al)); g.addColorStop(.3, col(C1, .1 * al)); g.addColorStop(1, col(C1, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // dikey ışın
    var bm = ctx.createLinearGradient(0, 0, 0, H); bm.addColorStop(0, col(C1, 0)); bm.addColorStop(.5, col(mix(C1, HI, .5), .14 * al)); bm.addColorStop(1, col(C1, 0)); ctx.fillStyle = bm; ctx.fillRect(p0[0] - R * .06, 0, R * .12, H);
    // yörünge parçacıkları (arka yarı)
    function orbit(front) {
      for (var i = 0; i < ORB.length; i++) {
        var a = ORB[i][0] + tm * (ORB[i][2] ? .0007 : -.0005), r = 210 + ORB[i][1] * 140 + ORB[i][2] * 60, ox = Math.cos(a) * r, oz = Math.sin(a) * r * .6;
        if ((oz > 0) !== front) continue; var p = P(ox, cy + Math.sin(a * 2 + tm * .001) * 40 + (ORB[i][2] ? 60 : -30), cz + oz); if (!p) continue;
        var s = clamp((10 + ORB[i][1] * 14) * p[2], 1.6, 14); ctx.fillStyle = col(i % 4 === 0 ? C2 : mix(C1, HI, .55), .95 * al); ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);

      }
    }
    orbit(false);
    // madalyon: dönerken genişliği değişen elips
    var ang = tm * .0011, sx = Math.max(.14, Math.abs(Math.cos(ang))), rx = R * sx, ry = R;
    var rim = ctx.createLinearGradient(p0[0] - rx, p0[1] - ry, p0[0] + rx, p0[1] + ry); rim.addColorStop(0, col(mix(C1, HI, .85), 1)); rim.addColorStop(.45, col(mix(C1, [0, 0, 0], .35), 1)); rim.addColorStop(.7, col(mix(C2, HI, .3), 1)); rim.addColorStop(1, col(mix(C1, HI, .6), 1));
    ctx.fillStyle = rim; ctx.beginPath(); ctx.ellipse(p0[0], p0[1], rx, ry, 0, 0, 6.2832); ctx.fill();
    var face = ctx.createRadialGradient(p0[0] - rx * .25, p0[1] - ry * .3, 0, p0[0], p0[1], ry); face.addColorStop(0, col(mix(C1, HI, .55), 1)); face.addColorStop(1, col(mix(C1, [0, 0, 0], .72), 1));
    ctx.fillStyle = face; ctx.beginPath(); ctx.ellipse(p0[0], p0[1], rx * .86, ry * .86, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = col(HI, .85); ctx.lineWidth = Math.max(1.2, R * .03); ctx.beginPath(); ctx.ellipse(p0[0], p0[1], rx * .72, ry * .72, 0, 0, 6.2832); ctx.stroke();
    if (R > 14 && sx > .3) { ctx.save(); ctx.translate(p0[0], p0[1]); ctx.scale(sx, 1); ctx.fillStyle = col(HI, .95 * al); ctx.font = '800 ' + Math.round(R * 1.0) + 'px Sora,Inter,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(CFG.glyph, 0, R * .04); ctx.restore(); }
    orbit(true);
  }
  function frame(tm) {
    if (!ctx) return; ctx.globalCompositeOperation = 'source-over';
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#010403'); bg.addColorStop(.5, col(mix(C1, [0, 0, 0], .9), 1)); bg.addColorStop(1, col(mix(C1, [0, 0, 0], .82), 1)); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var sy = w.pageYOffset || 0; camZ = sy * 1.25 + (reduce ? 0 : tm * .014); camXs += ((Math.sin(tm * .0003) * 70 + px * 110) - camXs) * .05; camYs += ((py * -60 + Math.cos(tm * .00025) * 24) - camYs) * .05;
    var i0 = Math.floor(camZ / SLICE); ctx.globalCompositeOperation = 'lighter';
    floor(tm); core(tm);
    ctx.globalCompositeOperation = 'source-over';
    for (var i = i0 + NS; i >= i0; i--) { tower(i, -1, tm); tower(i, 1, tm); }
    ctx.globalCompositeOperation = 'lighter'; lasers(tm); sparks(tm); ctx.globalCompositeOperation = 'source-over';
    var vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .85); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  }
  function loop(t) { if (!running) return; raf = w.requestAnimationFrame(loop); if (t - last < (mobile ? 33 : 16)) return; last = t; frame(t - t0); updateStage(); }
  /* ---------- karşılama sahnesi ---------- */
  function buildStage() {
    if (stage || !CFG.ok()) return; var hostEl = d.querySelector(CFG.host); hero = d.querySelector(CFG.hero); if (!hostEl && !hero) return;
    var s = d.createElement('section'); s.id = 'aeUltraStage'; s.className = 'aeu-stage ae-keep'; s.setAttribute('aria-label', CFG.label);
    var st = d.createElement('div'); st.className = 'aeu-sticky';
    CFG.acts.forEach(function (a, i) {
      var b = d.createElement('div'); b.className = 'aeu-act'; var kk = d.createElement('p'); kk.className = 'aeu-kick'; kk.textContent = a.k;
      var hh = d.createElement(i === 0 ? 'h1' : 'h2'); hh.className = 'aeu-h'; a.h.forEach(function (ln, j) { var sp = d.createElement('span'); sp.textContent = ln; if (j) sp.className = 'o'; hh.appendChild(sp); });
      var pp = d.createElement('p'); pp.className = 'aeu-p'; pp.textContent = a.p; b.appendChild(kk); b.appendChild(hh); b.appendChild(pp);
      if (a.cta) {
        var r = d.createElement('div'); r.className = 'aeu-cta';
        var b1 = d.createElement('button'); b1.type = 'button'; b1.className = 'aeu-btn primary'; b1.textContent = CFG.cta1; b1.addEventListener('click', function () { CFG.onCta1(); });
        var b2 = d.createElement('button'); b2.type = 'button'; b2.className = 'aeu-btn'; b2.textContent = CFG.cta2; b2.addEventListener('click', function () { CFG.onCta2(); });
        r.appendChild(b1); r.appendChild(b2); b.appendChild(r);
      }
      st.appendChild(b); acts.push(b);
    });
    var n = CFG.acts.length, ct = d.createElement('div'); ct.className = 'aeu-count'; ct.setAttribute('aria-hidden', 'true'); ct.innerHTML = '<b>01</b> / 0' + n;
    var ly = d.createElement('div'); ly.className = 'aeu-layers'; ly.setAttribute('aria-hidden', 'true'); ly.innerHTML = '<i></i><i></i><i></i>';
    var cue = d.createElement('div'); cue.className = 'aeu-cue'; cue.setAttribute('aria-hidden', 'true'); cue.innerHTML = CFG.cue + '<i></i>';
    var lc = d.createElement('div'); lc.className = 'aeu-launch'; lc.setAttribute('data-launch-countdown', ''); lc.setAttribute('data-variant', 'bar'); lc.setAttribute('data-brand', CFG.brand); lc.setAttribute('data-accent', CFG.c1);
    st.appendChild(ct); st.appendChild(ly); st.appendChild(cue); st.appendChild(lc); s.appendChild(st); if (w.AethrionLaunch) w.AethrionLaunch.mount(lc);
    if (hero && hero.parentNode) { hero.parentNode.insertBefore(s, hero); hero.classList.add('aeu-hidden'); } else hostEl.insertBefore(s, hostEl.firstChild);
    stage = s; html.classList.add('aeu-has-stage');
  }
  function destroyStage() { if (stage) { stage.remove(); stage = null; acts = []; actNow = -1; html.classList.remove('aeu-has-stage'); if (hero) hero.classList.remove('aeu-hidden'); } }
  function updateStage() {
    if (running && CFG.guest()) buildStage(); else if (stage && !CFG.guest()) destroyStage();
    if (!stage) { if (cv) cv.style.opacity = '.6'; return; }
    var n = CFG.acts.length, r = stage.getBoundingClientRect(), span = Math.max(1, r.height - w.innerHeight), p = clamp(-r.top / span, 0, .9999), idx = Math.min(n - 1, Math.floor(p * n)), inStage = r.bottom > w.innerHeight * .35;
    if (idx !== actNow) { actNow = idx; acts.forEach(function (a, i) { a.classList.toggle('on', i === idx); }); var c = stage.querySelector('.aeu-count b'); if (c) c.textContent = '0' + (idx + 1); stage.querySelectorAll('.aeu-layers i').forEach(function (e, i) { e.classList.toggle('on', i === Math.min(2, idx)); }); }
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
  w.addEventListener('aethrion:design', check); w.addEventListener('ultra:design', check);
  w.addEventListener('resize', function () { mobile = Math.min(w.innerWidth, w.innerHeight) < 700; resize(); updateStage(); }, { passive: true });
  w.addEventListener('pointermove', onMove, { passive: true }); w.addEventListener('scroll', function () { if (running && reduce) { frame(0); updateStage(); } }, { passive: true });
  d.addEventListener('visibilitychange', function () { if (d.hidden) { running = false; w.cancelAnimationFrame(raf); } else if (html.getAttribute('data-design') === 'ultra' && cv) { running = true; raf = w.requestAnimationFrame(loop); } });
  try { new MutationObserver(function () { if (running) updateStage(); }).observe(d.body || html, { attributes: true, attributeFilter: ['class'] }); } catch (_) {}
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', check); else check();
  w.AethrionUltra = w.UltraEngine = { start: start, stop: stop, frame: function () { frame(w.performance.now() - t0); } };
})(window, document);
