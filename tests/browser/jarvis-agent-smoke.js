const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><div id="aeJvMessages"></div><form id="aeJvForm"><input id="aeJvInput"></form></body></html>');
  await p.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(u); return { closed: false, close() { this.closed = true; window.__closed = (window.__closed || 0) + 1; }, focus() {} }; }; window.confirm = () => true;
    document.getElementById('aeJvForm').addEventListener('submit', e => { e.preventDefault(); const m = document.getElementById('aeJvMessages'), n = document.createElement('div'); n.className = 'ae-jv-message ae-jv-assistant'; const q = document.createElement('p'); q.textContent = 'Yanıt: ' + document.getElementById('aeJvInput').value; n.append(q); setTimeout(() => m.append(n), 50); }); });
  const root = path.resolve(__dirname, '..', '..');
  for (const f of ['aethrion-jarvis-hud.js', 'aethrion-jarvis-agent.js', 'aethrion-jarvis-byok.js', 'aethrion-jarvis-unify.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(root, f), 'utf8') });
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
  await t(() => [...document.querySelectorAll('.ah-dock button')].some(x => /Bulut modeller/.test(x.textContent)), 'dock: Bulut modeller');
  await t(() => { const B = AethrionByok; const o = B.providers.find(p => p.id === 'openai'), n = B.providers.find(p => p.id === 'nvidia'); const r = B.build(o, 'sk-test-0123456789abcdef', 'gpt-4o-mini', [{ role: 'user', content: 'x' }]); return /^https:\/\/api\.openai\.com\//.test(r.url) && r.init.headers.Authorization === 'Bearer sk-test-0123456789abcdef' && r.init.credentials === 'omit' && /^https:\/\/integrate\.api\.nvidia\.com\//.test(n.url) && B.providers.every(p => /^https:\/\//.test(p.url)); }, 'bulut sağlayıcı istekleri yalnızca sabit HTTPS adreslerine, anahtar Authorization başlığında');
  await t(() => AethrionByok.parse({ choices: [{ message: { content: ' merhaba ' } }] }) === 'merhaba' && AethrionByok.parse({}) === '' && !AethrionByok.validKey('kısa') && AethrionByok.validKey('sk-abcdefghijklmnop1234') && !AethrionByok.active(), 'yanıt çözümleme ve anahtar doğrulama; anahtar yokken etkin değil');
  await p.evaluate(() => { window.__fetched = []; window.fetch = (u, i) => { window.__fetched.push(u); if (/api\.openai\.com/.test(u)) return Promise.resolve({ ok: false, status: 401, json: () => ({}) }); return Promise.resolve({ ok: true, status: 200, json: () => ({ choices: [{ message: { content: 'selam' } }] }) }); }; AethrionByok.save({ remember: false, mode: 'seq', items: { openai: { on: true, key: 'sk-abcdefghijklmnop1234', model: 'gpt-4o-mini' }, groq: { on: true, key: 'gsk_abcdefghijklmnop1234', model: 'llama-3.3-70b-versatile' } } }); });
  await t(async () => AethrionByok.active(), 'etkin anahtar tanınır');
  const rr = await p.evaluate(async () => { const r = await AethrionByok.ask([{ role: 'user', content: 'x' }]); return { r, f: window.__fetched }; });
  await t(() => true, 'sıra: OpenAI hata verince Groq’a geçer'); if (!(rr.r.provider === 'Groq' && rr.f.length === 2 && /api\.openai\.com/.test(rr.f[0]) && /groq/.test(rr.f[1]))) { console.log('FAIL fallback', JSON.stringify(rr)); process.exitCode = 1; }
  const rc = await p.evaluate(async () => { const c = AethrionByok.load(); c.mode = 'race'; AethrionByok.save(c); window.fetch = (u) => /groq/.test(u) ? new Promise(r => setTimeout(() => r({ ok: true, status: 200, json: () => ({ choices: [{ message: { content: 'hizli' } }] }) }), 20)) : new Promise(r => setTimeout(() => r({ ok: true, status: 200, json: () => ({ choices: [{ message: { content: 'yavas' } }] }) }), 400)); const t0 = Date.now(); const r = await AethrionByok.ask([{ role: 'user', content: 'x' }], [{ name: 'Ollama (yerel)', run: () => new Promise(res => setTimeout(() => res('orta'), 150)) }]); return { r, ms: Date.now() - t0 }; });
  if (!(rc.r.provider === 'Groq' && rc.ms < 300)) { console.log('FAIL yarış modu', JSON.stringify(rc)); process.exitCode = 1; } else console.log('ok yarış modu: en hızlı yanıt veren kazanır (Ollama dahil)');
  /* Anahtarsız: site modelleri (aethrionChat) + Ollama yarışır; ollama açık olsa bile site modelleri çağrılır. */
  const sm = await p.evaluate(async () => {
    AethrionByok.save({ remember: false, mode: 'race', items: {} }); AethrionAgent.setLocal({ on: true });
    window.__site = 0; window.Parse = { Cloud: { run: (fn) => { if (fn === 'aethrionChat') { window.__site++; return new Promise(r => setTimeout(() => r({ success: true, reply: 'siteden' }), 30)); } return Promise.resolve({}); } } };
    window.fetch = () => new Promise(r => setTimeout(() => r({ ok: true, status: 200, json: () => ({ message: { content: 'ollamadan' } }) }), 500));
    AethrionHud.run('fotosentez nedir kısaca anlat'); await new Promise(r => setTimeout(r, 900));
    return { site: window.__site, txt: document.body.innerText.includes('siteden') };
  });
  if (!(sm.site === 1 && sm.txt)) { console.log('FAIL site modelleri yarışı', JSON.stringify(sm)); process.exitCode = 1; } else console.log('ok Ollama açıkken de site modelleri (28) çağrılır, ilk yanıt kazanır');
  await p.evaluate(() => AethrionHud.run('yerel model')); await t(() => !!document.querySelector('.ah-win code'), 'yerel model rehberi açılır');
  await t(() => !document.querySelector('.ae-jv-panel:not([hidden])'), 'ayrı asistan paneli açılmaz');
  if (errs.length) { console.log('PAGEERR', errs); process.exitCode = 1; }
  await b.close();
})();
