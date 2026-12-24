const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'aethrion-device.js'), 'utf8');
function run(ua, extra) {
  const attrs = {}, cls = new Set();
  const el = { setAttribute: (k, v) => { attrs[k] = v; }, classList: { toggle: (c, on) => on ? cls.add(c) : cls.delete(c) } };
  const doc = { documentElement: el, head: { appendChild() {} }, createElement: () => ({ setAttribute() {}, textContent: '' }) };
  const w = { navigator: Object.assign({ userAgent: ua, maxTouchPoints: 0 }, extra || {}), screen: { width: 1920 }, document: doc, dispatchEvent() {}, CustomEvent: function () {} };
  w.window = w; vm.runInNewContext(src, Object.assign(w, { document: doc }));
  return { i: w.AethrionDevice.info(), rec: w.AethrionDevice.recommend(), attrs, cls };
}
const W7 = 'Mozilla/5.0 (Windows NT 6.1; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36';
let r = run(W7); assert.strictEqual(r.i.osVer, '7'); assert.strictEqual(r.i.bits, '64'); assert.strictEqual(r.rec, 'Windows7'); assert(r.cls.has('ae-lite'), 'Win7 hafif mod');
r = run('Mozilla/5.0 (Windows NT 6.1) AppleWebKit/537.36 Chrome/49.0 Safari/537.36'); assert.strictEqual(r.i.bits, '32'); assert.strictEqual(r.rec, 'Windows7-32');
r = run('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'); assert.strictEqual(r.rec, 'Windows'); assert(!r.cls.has('ae-lite'), 'Win10/11 görünümü değişmez'); assert.strictEqual(r.attrs['data-device'], 'desktop');
r = run('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'); assert.strictEqual(r.rec, 'Windows32');
r = run('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15'); assert.strictEqual(r.rec, 'Mac'); assert.strictEqual(r.i.os, 'mac');
r = run('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'); assert.strictEqual(r.rec, 'Linux');
r = run('Mozilla/5.0 (X11; Pardus; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'); assert.strictEqual(r.rec, 'Pardus');
r = run('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'); assert.strictEqual(r.i.device, 'mobile'); assert.strictEqual(r.rec, 'phone'); assert(!r.cls.has('ae-lite'));
r = run('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36'); assert.strictEqual(r.i.device, 'mobile'); assert.strictEqual(r.i.os, 'android');
r = run('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', { maxTouchPoints: 5 }); assert.strictEqual(r.i.os, 'ios'); assert.strictEqual(r.i.device, 'tablet');
r = run('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', { deviceMemory: 2, hardwareConcurrency: 2 }); assert(r.cls.has('ae-lite'), 'zayıf donanım hafif mod');
console.log('cihaz algılama testleri geçti');
