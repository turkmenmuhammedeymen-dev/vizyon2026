const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route('**/*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>x</body></html>' }));
  await p.goto('http://localhost/index.html');
  await p.evaluate(() => { window.Parse = { User: { current: () => ({ id: 'u1', get: k => (k === 'plan' ? 'free' : 'user') }) } }; window.__n = []; window.showNotification = m => window.__n.push(m); window.openV27ApiKeyGenerator = () => window.__n.push('A27 modalı bulunamadı!'); });
  await p.addScriptTag({ content: fs.readFileSync(path.resolve(__dirname, '..', '..', 'aethrion-apikeys.js'), 'utf8') });
  const same = await p.evaluate(() => window.openV27ApiKeyGenerator === window.AethrionApiKeys.open && window.openAethrionApiKeyGenerator === window.AethrionApiKeys.open);
  console.log(same ? 'ok eski modal yerine Developer sayfası bağlandı' : 'FAIL'); if (!same) process.exitCode = 1;
  await Promise.all([p.waitForURL('**/aethrion-developer.html'), p.evaluate(() => window.openAethrionApiKeyGenerator())]);
  console.log('ok ücretsiz kullanıcı Developer sayfasına yönlendi');
  await b.close();
})();
