/* «Kendi API Anahtarımı Kullan»: kasa arayüzü + mod seçici (sahte Parse ile). */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..', '..'), b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><div id="apiModeStatus"></div><button id="btnSiteAI" class="active"></button><button id="btnCustomAI"></button><div id="dashboardAiMessages"></div></body></html>');
  await p.evaluate(() => {
    window.__calls = []; let hasPw = false; const keys = [{ id: 'k1', name: '<img src=x onerror=window.__xss=1>OpenAI', createdAt: 1 }];
    window.showNotification = () => {};
    window.Parse = { User: { current: () => ({ id: 'u' }) }, Cloud: { run: (fn, prm) => { window.__calls.push([fn, prm]);
      if (fn === 'getUserApiKeys') return Promise.resolve({ success: true, hasPassword: hasPw, apiKeys: keys.slice() });
      if (fn === 'setApiPassword') { hasPw = true; return Promise.resolve({ success: true }); }
      if (fn === 'saveUserApiKey') { keys.push({ id: 'k2', name: prm.name }); return Promise.resolve({ success: true }); }
      return Promise.resolve({ success: true }); } } };
  });
  await p.addScriptTag({ content: fs.readFileSync(path.join(root, 'aethrion-myapi.js'), 'utf8') });
  const ok = []; const t = (c, m) => { ok.push(c); console.log((c ? 'ok ' : 'FAIL ') + m); };
  await p.evaluate(() => window.openApiKeySelectionModal()); await p.waitForSelector('#aeMyApi h2');
  t(await p.locator('#aeMyApi input[placeholder^="API şifresi (en az"]').count() === 1, 'şifre yokken önce API şifresi belirleme formu');
  await p.fill('#aeMyApi input[placeholder^="API şifresi (en az"]', 'kisaa'); await p.fill('#aeMyApi input[placeholder$="(tekrar)"]', 'kisaa'); await p.click('text=Şifreyi kaydet');
  t(!(await p.evaluate(() => window.__calls.some(c => c[0] === 'setApiPassword'))), 'kısa şifre sunucuya gönderilmez');
  await p.fill('#aeMyApi input[placeholder^="API şifresi (en az"]', 'uzunsifre1'); await p.fill('#aeMyApi input[placeholder$="(tekrar)"]', 'uzunsifre1'); await p.click('text=Şifreyi kaydet');
  await p.waitForSelector('text=Anahtar ekle');
  t(await p.evaluate(() => window.__calls.some(c => c[0] === 'setApiPassword' && c[1].password === 'uzunsifre1')), 'API şifresi belirlendi');
  t(await p.evaluate(() => !window.__xss) && await p.locator('#aeMyApi .row b').first().textContent().then(x => x.includes('<img')), 'anahtar adı metin olarak gösterilir (XSS yok)');
  await p.click('#aeMyApi .chips button >> text=Groq'); await p.fill('#aeMyApi input[type=password][placeholder="API anahtarı"]', 'gsk_abcdefghijklmnop1234'); await p.click('text=Anahtarı kaydet');
  await p.waitForSelector('#aeMyApi .row >> nth=1');
  t(await p.evaluate(() => window.__calls.some(c => c[0] === 'saveUserApiKey' && /Groq/.test(c[1].name) && c[1].value === 'gsk_abcdefghijklmnop1234')), 'anahtar kaydedildi (isimde sağlayıcı)');
  await p.selectOption('#aeMyApi select', 'all'); await p.click('text=Uygula');
  t(await p.evaluate(() => window.currentAIMode === 'custom' && window.customAIKeyIds === 'all' && document.getElementById('btnCustomAI').classList.contains('active')), 'mod: kendi API (hepsi) uygulanır');
  await p.evaluate(() => window.switchToSiteAI());
  t(await p.evaluate(() => window.currentAIMode === 'site' && document.getElementById('btnSiteAI').classList.contains('active')), 'mod: site modellerine dönüş');
  const bad = ok.some(x => !x) || errs.length; if (errs.length) console.log('FAIL sayfa hataları', errs);
  await b.close(); process.exit(bad ? 1 : 0);
})();
