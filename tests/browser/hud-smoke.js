const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><form id="aeJvForm"><input id="aeJvInput"></form></body></html>');
  await p.evaluate(() => { window.__sent = []; document.getElementById('aeJvForm').addEventListener('submit', e => { e.preventDefault(); window.__sent.push(document.getElementById('aeJvInput').value); });
    window.Parse = { User: { current: () => ({ id: 'u1' }) }, Cloud: { run: async (n, a) => ({ items: [{ title: '<img src=x onerror=window.__xss=1>Başlık', link: 'https://ex.com/1', source: 'Test', at: null }] }) } };
    window.open = u => { window.__opened = u; return {}; }; window.confirm = () => true; });
  await p.addScriptTag({ content: fs.readFileSync(path.resolve(__dirname, '..', '..', 'aethrion-jarvis-hud.js'), 'utf8') });
  const t = async (f, m) => { if (!(await p.evaluate(f))) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
  await p.evaluate(() => window.openAethrionJarvisHud()); await p.waitForSelector('.ah-clock');
  await t(() => !!document.querySelector('.ah-orb canvas') && document.querySelector('.ah-clock').textContent.length > 4, 'HUD açılıyor, saat çalışıyor');
  await p.evaluate(() => AethrionHud.run('jarvis haberleri getir')); await p.waitForSelector('.ah-news a');
  await t(() => !window.__xss && document.querySelector('.ah-news a').textContent.includes('<img'), 'haber başlığı güvenle gösteriliyor');
  await p.evaluate(() => AethrionHud.run('youtube aç https://youtu.be/dQw4w9WgXcQ')); await p.waitForSelector('.ah-win iframe');
  await t(() => document.querySelector('.ah-win iframe').src.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'), 'video yalnızca doğrulanmış YouTube kimliğiyle');
  await p.evaluate(() => AethrionHud.run('video aç https://evil.example/x')); await t(() => document.querySelectorAll('.ah-win iframe').length === 1, 'kötü adres iframe açmaz');
  await p.evaluate(() => AethrionHud.run('youtube aç')); await t(() => window.__opened === 'https://www.youtube.com/', 'site açma komutu');
  await p.evaluate(() => AethrionHud.run('bana bir şiir yaz')); await t(() => window.__sent.includes('bana bir şiir yaz'), 'bilinmeyen komut asistana (LLM) gider');
  await p.evaluate(() => AethrionHud.close()); await p.evaluate(() => { AethrionHud.open(); }); 
  await p.setViewportSize({ width: 380, height: 700 }); await t(() => !!document.querySelector('.ah'), 'mobil görünüm açık');
  await p.keyboard.press('Escape'); await t(() => !document.querySelector('.ah'), 'Esc ile kapanır');
  if (errs.length) { console.log('FAIL', errs); process.exitCode = 1; }
  await b.close();
})();
