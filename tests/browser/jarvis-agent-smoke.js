const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><div id="aeJvMessages"></div><form id="aeJvForm"><input id="aeJvInput"></form></body></html>');
  await p.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); return { closed: false, close() { this.closed = true; window.__closed = (window.__closed || 0) + 1; }, focus() {} }; }; window.confirm = () => true;
    document.getElementById('aeJvForm').addEventListener('submit', e => { e.preventDefault(); const m = document.getElementById('aeJvMessages'), n = document.createElement('div'); n.className = 'ae-jv-message ae-jv-assistant'; const q = document.createElement('p'); q.textContent = 'Yanıt: ' + document.getElementById('aeJvInput').value; n.append(q); setTimeout(() => m.append(n), 50); }); });
  const root = path.resolve(__dirname, '..', '..');
  for (const f of ['aethrion-jarvis-hud.js', 'aethrion-jarvis-agent.js', 'aethrion-jarvis-unify.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(root, f), 'utf8') });
  const t = async (f, m) => { if (!(await p.evaluate(f))) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
  await t(() => window.startJarvisMode === window.openJarvisPanel && typeof window.startJarvisMode === 'function', 'tüm JARVIS girişleri tek fonksiyon');
  await p.evaluate(() => window.startJarvisMode()); await p.waitForSelector('.ah-clock');
  await t(() => !!document.querySelector('.ah-dock') && [...document.querySelectorAll('.ah-dock button')].some(x => /Ajanda/.test(x.textContent)) && [...document.querySelectorAll('.ah-dock button')].some(x => /Yerel model/.test(x.textContent)), 'ajanda ve yerel model düğmeleri HUD dock’unda');
  await t(() => { const A = AethrionAgent, n = new Date(2026, 11, 22, 10, 0); const r = A.parseCommand('yarın 15:00 toplantı ekle', n); return r && r.title === 'Toplantı' && r.at.getDate() === 23 && r.at.getHours() === 15; }, 'yarın 15:00 toplantı çözümlenir');
  await t(() => { const r = AethrionAgent.parseCommand('10 dakika sonra su içmeyi hatırlat', new Date(2026, 11, 22, 10, 0)); return r && /su/i.test(r.title) && r.at.getMinutes() === 10; }, 'göreli hatırlatıcı çözümlenir');
  await t(() => AethrionAgent.parseCommand('bana bir şiir yaz') === null && AethrionAgent.parseCommand('5 dakika sayaç kur') === null, 'sıradan komut ajandaya karışmaz');
  await t(() => AethrionAgent.localUrl('http://localhost:11434') && AethrionAgent.localUrl('http://127.0.0.1:1234') && !AethrionAgent.localUrl('https://evil.com') && !AethrionAgent.localUrl('http://localhost.evil.com'), 'yerel model adresi yalnızca localhost');
  await p.evaluate(() => AethrionHud.run('cuma 09.30 randevu ekle')); await t(() => AethrionAgent.events().some(e => /randevu/i.test(e.title)) && /Ajandaya ekledim/.test(document.querySelector('.ah-say').textContent), 'komutla ajandaya eklenir');
  await p.evaluate(() => AethrionHud.run('takvimim')); await p.waitForSelector('.ah-win');
  await t(() => AethrionAgent.ics().includes('BEGIN:VEVENT') && AethrionAgent.ics().includes('SUMMARY:'), '.ics üretilir');
  await p.evaluate(() => AethrionHud.run('spotify aç')); await t(() => window.__opened.includes('https://open.spotify.com/'), 'uygulama açılır');
  await p.evaluate(() => AethrionHud.run('spotify kapat')); await t(() => window.__closed === 1, 'JARVIS’in açtığı pencere kapanır');
  await p.evaluate(() => AethrionHud.run('whatsapp kapat')); await t(() => /açtığı bir pencere yok/.test(document.querySelector('.ah-say').textContent), 'açmadığı sekmeyi kapatmaz, dürüst söyler');
  await p.evaluate(() => AethrionHud.run('bana bir şiir yaz')); await p.waitForFunction(() => /Yanıt: bana bir şiir yaz/.test(document.querySelector('.ah-say').textContent), null, { timeout: 5000 }); await t(() => true, 'gizli asistan yanıtı HUD’da gösterilir');
  await p.evaluate(() => AethrionHud.run('yerel model')); await t(() => !!document.querySelector('.ah-win code'), 'yerel model rehberi açılır');
  await t(() => !document.querySelector('.ae-jv-panel:not([hidden])'), 'ayrı asistan paneli açılmaz');
  if (errs.length) { console.log('PAGEERR', errs); process.exitCode = 1; }
  await b.close();
})();
