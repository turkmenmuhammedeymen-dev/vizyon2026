/* AETHRION QR — dependency-free QR Code encoder (byte mode, ECC level M, versions 1-10).
   API: window.AethrionQR.matrix(text) -> boolean[][];  .svg(text, px) -> SVG string;  .draw(canvas, text, px) */
(function (w) {
  'use strict';
  if (w.AethrionQR) return;
  /* [ecc codewords per block, blocks group1, data cw group1, blocks group2, data cw group2] for level M */
  var M_TABLE = [null, [10,1,16,0,0],[16,1,28,0,0],[26,1,44,0,0],[18,2,32,0,0],[24,2,43,0,0],[16,4,27,0,0],[18,4,31,0,0],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
  var ALIGN = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  var EXP = new Array(512), LOG = new Array(256);
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function gmul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function rsGen(n) { var g = [1]; for (var i = 0; i < n; i++) { var ng = new Array(g.length + 1).fill(0); for (var j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); } g = ng; } return g; }
  function rsEnc(data, n) { var g = rsGen(n), r = new Array(n).fill(0); data.forEach(function (d) { var f = d ^ r[0]; r.shift(); r.push(0); for (var i = 0; i < n; i++) r[i] ^= gmul(g[i + 1], f); }); return r; }
  function utf8(s) { return Array.from(unescape(encodeURIComponent(s))).map(function (c) { return c.charCodeAt(0); }); }
  function capacity(v) { var t = M_TABLE[v]; return t[1] * t[2] + t[3] * t[4]; }
  function bits(val, len, out) { for (var i = len - 1; i >= 0; i--) out.push((val >> i) & 1); }
  function formatBits(mask) { var d = (0 << 3) | mask; /* ECC M = 00 */ var r = d << 10; for (var i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); return ((d << 10) | r) ^ 0x5412; }
  function versionBits(v) { var r = v << 12; for (var i = 17; i >= 12; i--) if ((r >> i) & 1) r ^= 0x1f25 << (i - 12); return (v << 12) | r; }
  function build(text) {
    var bytes = utf8(text), v = 1;
    while (v <= 10 && capacity(v) < bytes.length + (v < 10 ? 2 : 3)) v++;
    if (v > 10) throw new Error('QR: metin çok uzun');
    var cap = capacity(v), b = [];
    bits(4, 4, b); bits(bytes.length, v < 10 ? 8 : 16, b); bytes.forEach(function (x) { bits(x, 8, b); });
    for (var t = 0; t < 4 && b.length < cap * 8; t++) b.push(0);
    while (b.length % 8) b.push(0);
    for (var pad = 0; b.length < cap * 8; pad++) bits(pad % 2 ? 0x11 : 0xec, 8, b);
    var cw = []; for (var i = 0; i < b.length; i += 8) { var x = 0; for (var k = 0; k < 8; k++) x = (x << 1) | b[i + k]; cw.push(x); }
    var T = M_TABLE[v], blocks = [], pos = 0, n;
    for (n = 0; n < T[1]; n++) { blocks.push(cw.slice(pos, pos + T[2])); pos += T[2]; }
    for (n = 0; n < T[3]; n++) { blocks.push(cw.slice(pos, pos + T[4])); pos += T[4]; }
    var ecs = blocks.map(function (bl) { return rsEnc(bl, T[0]); }), out = [], maxd = Math.max(T[2], T[4] || 0);
    for (i = 0; i < maxd; i++) blocks.forEach(function (bl) { if (i < bl.length) out.push(bl[i]); });
    for (i = 0; i < T[0]; i++) ecs.forEach(function (e) { out.push(e[i]); });
    var size = 17 + 4 * v, m = [], fn = [];
    for (i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(r, c, val) { m[r][c] = !!val; fn[r][c] = true; }
    function finder(r, c) { for (var dy = -1; dy <= 7; dy++) for (var dx = -1; dx <= 7; dx++) { var y = r + dy, x = c + dx; if (y < 0 || x < 0 || y >= size || x >= size) continue; var on = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6 && (dy === 0 || dy === 6 || dx === 0 || dx === 6 || (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4)); set(y, x, on); } }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    var al = ALIGN[v];
    al.forEach(function (ar) { al.forEach(function (ac) { if ((ar === 6 && ac === 6) || (ar === 6 && ac === al[al.length - 1]) || (ac === 6 && ar === al[al.length - 1])) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ar + dy, ac + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1); }); });
    set(size - 8, 8, true);
    for (i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, false); if (!fn[i][8]) set(i, 8, false); }
    for (i = 0; i < 8; i++) { if (!fn[8][size - 1 - i]) set(8, size - 1 - i, false); if (!fn[size - 1 - i][8]) set(size - 1 - i, 8, false); }
    if (v >= 7) { var vb = versionBits(v); for (i = 0; i < 18; i++) { var bit = (vb >> i) & 1, a = Math.floor(i / 3), c2 = i % 3 + size - 11; set(a, c2, bit); set(c2, a, bit); } }
    var data = []; out.forEach(function (x) { bits(x, 8, data); });
    function place(mask) {
      var mm = m.map(function (r) { return r.slice(); }), idx = 0, up = true;
      for (var col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (var k = 0; k < size; k++) {
          var row = up ? size - 1 - k : k;
          for (var j = 0; j < 2; j++) {
            var cc = col - j; if (fn[row][cc]) continue;
            var bit = idx < data.length ? data[idx++] : 0, inv;
            switch (mask) { case 0: inv = (row + cc) % 2 === 0; break; case 1: inv = row % 2 === 0; break; case 2: inv = cc % 3 === 0; break; case 3: inv = (row + cc) % 3 === 0; break; case 4: inv = (Math.floor(row / 2) + Math.floor(cc / 3)) % 2 === 0; break; case 5: inv = (row * cc) % 2 + (row * cc) % 3 === 0; break; case 6: inv = ((row * cc) % 2 + (row * cc) % 3) % 2 === 0; break; default: inv = ((row + cc) % 2 + (row * cc) % 3) % 2 === 0; }
            mm[row][cc] = !!(bit ^ (inv ? 1 : 0));
          }
        }
        up = !up;
      }
      var f = formatBits(mask);
      for (i = 0; i < 15; i++) {
        var bt = !!((f >> i) & 1);
        if (i < 6) mm[i][8] = bt; else if (i < 8) mm[i + 1][8] = bt; else mm[size - 15 + i][8] = bt;
        if (i < 8) mm[8][size - 1 - i] = bt; else if (i < 9) mm[8][15 - i] = bt; else mm[8][14 - i] = bt;
      }
      mm[size - 8][8] = true;
      return mm;
    }
    function penalty(g) {
      var p = 0, r, c, run, n2;
      for (r = 0; r < size; r++) { run = 1; for (c = 1; c < size; c++) { if (g[r][c] === g[r][c - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (c = 0; c < size; c++) { run = 1; for (r = 1; r < size; r++) { if (g[r][c] === g[r - 1][c]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (r = 0; r < size - 1; r++) for (c = 0; c < size - 1; c++) if (g[r][c] === g[r][c + 1] && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 1][c + 1]) p += 3;
      var pat = [1,0,1,1,1,0,1,0,0,0,0], pat2 = pat.slice().reverse();
      function hit(get) { for (var s = 0; s <= size - 11; s++) { var a = true, b2 = true; for (var q = 0; q < 11; q++) { var val = get(s + q) ? 1 : 0; if (val !== pat[q]) a = false; if (val !== pat2[q]) b2 = false; } if (a) p += 40; if (b2) p += 40; } }
      for (r = 0; r < size; r++) hit(function (x) { return g[r][x]; });
      for (c = 0; c < size; c++) hit(function (x) { return g[x][c]; });
      n2 = 0; g.forEach(function (row) { row.forEach(function (x) { if (x) n2++; }); });
      p += Math.floor(Math.abs(n2 * 20 - size * size * 10) / (size * size)) * 10;
      return p;
    }
    var best = null, bp = 1e9;
    for (var mk = 0; mk < 8; mk++) { var g = place(mk), pp = penalty(g); if (pp < bp) { bp = pp; best = g; } }
    return best;
  }
  function svg(text, px) {
    var g = build(text), n = g.length, q = 4, s = n + q * 2, d = '';
    g.forEach(function (row, r) { row.forEach(function (on, c) { if (on) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z'; }); });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" width="' + (px || 220) + '" height="' + (px || 220) + '" shape-rendering="crispEdges" role="img" aria-label="QR kod"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#050d0c"/></svg>';
  }
  function draw(canvas, text, px) {
    var g = build(text), n = g.length, q = 4, s = n + q * 2, k = Math.max(1, Math.floor((px || 220) / s));
    canvas.width = canvas.height = s * k; var x = canvas.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, canvas.width, canvas.height); x.fillStyle = '#050d0c';
    g.forEach(function (row, r) { row.forEach(function (on, c) { if (on) x.fillRect((c + q) * k, (r + q) * k, k, k); }); });
  }
  w.AethrionQR = { matrix: build, svg: svg, draw: draw };
  if (typeof module !== 'undefined') module.exports = w.AethrionQR;
})(typeof window !== 'undefined' ? window : globalThis);
