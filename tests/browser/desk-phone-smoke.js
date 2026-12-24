/* Masaüstü panelinde «Telefon uygulamasını indir» düğmesi + QR penceresi (sahte panel altyapısıyla; ağ/sayfa zamanlamasından bağımsız). */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..', '..'), b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><div id="stage"><div class="aep-body"></div></div></body></html>');
  await p.evaluate(() => {
    const st = document.getElementById('stage');
    window.__aethrionPanels = { builtin: {}, stage: () => st, setHead() {}, $: (s, r) => (r || document).querySelector(s), note() {} };
  });
  for (const f of ['aethrion-qr.js', 'aethrion-desktop-panel.js', 'aethrion-desk.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(root, f), 'utf8') });
  await p.waitForFunction(() => window.__aethrionPanels.builtin['AETHRION Masaüstü'], null, { timeout: 10000 });
  await p.evaluate(() => window.__aethrionPanels.builtin['AETHRION Masaüstü']('AETHRION Masaüstü'));
  const nb = await p.locator('button[data-a=phone]').count();
  await p.evaluate(() => document.querySelector('[data-a=phone]').click());
  const mo = await p.locator('#aeKmModal').count(), qr = await p.locator('#aeKmModal svg').count();
  const good = nb === 1 && mo === 1 && qr >= 1 && !errs.length;
  console.log((good ? 'ok' : 'FAIL') + ' masaüstü panelinde telefon indirme düğmesi + QR penceresi', good ? '' : JSON.stringify({ nb, mo, qr, errs }));
  await b.close(); process.exit(good ? 0 : 1);
})();
