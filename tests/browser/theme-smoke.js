const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const server = http.createServer((request, response) => {
  let pathname = decodeURIComponent(request.url.split('?')[0]);
  if (pathname === '/') pathname = '/index.html';
  const file = path.join(root, pathname);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    response.statusCode = 404;
    return response.end();
  }
  response.setHeader('content-type', {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml'
  }[path.extname(file)] || 'application/octet-stream');
  response.end(path.extname(file) === '.html'
    ? fs.readFileSync(file, 'utf8').replace(/ integrity="[^"]*"/g, '')
    : fs.readFileSync(file));
});

server.listen(0, async () => {
  const port = server.address().port;
  let failures = 0;
  const check = (condition, message) => {
    if (!condition) {
      console.error('HATA:', message);
      failures++;
    }
  };
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1300, height: 900 } });
  const fake = fs.readFileSync(path.join(root, 'tests/browser/fakeparse.js'), 'utf8');

  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.includes('parse@6')) return route.fulfill({ contentType: 'application/javascript', body: fake });
    if (url.startsWith(`http://localhost:${port}`)) return route.continue();
    return route.abort();
  });

  for (const pageName of ['index.html', 'gizlilik.html']) {
    const page = await context.newPage();
    const errors = [];
    await page.addInitScript(() => localStorage.removeItem('aethrion_theme'));
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`http://localhost:${port}/${pageName}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);

    const state = () => page.evaluate(() => [
      localStorage.getItem('aethrion_theme'),
      document.documentElement.getAttribute('data-ae-theme'),
      document.documentElement.getAttribute('data-theme'),
      getComputedStyle(document.body).backgroundColor,
      document.querySelectorAll('[data-ae-ob]').length,
      getComputedStyle(document.documentElement).backgroundColor,
      getComputedStyle(document.body, '::before').backgroundImage
    ]);
    let current = await state();
    check(current[0] === null && current[1] === 'dark' && current[3] === 'rgb(0, 0, 0)',
      `${pageName} dark default ${JSON.stringify(current.slice(0, 4))}`);

    await page.evaluate(() => document.querySelector('.theme-toggle-btn,.nav-theme-btn').click());
    for (let attempt = 0; attempt < 30; attempt++) {
      await page.waitForTimeout(1000);
      if (await page.evaluate(() => document.documentElement.getAttribute('data-ae-theme') === 'light')) break;
    }
    current = await state();
    const lightSurface = pageName === 'gizlilik.html'
      ? current[3] === 'rgb(243, 246, 255)'
      : current[3] !== 'rgb(0, 0, 0)' &&
        current[5] === 'rgb(238, 243, 255)' &&
        /radial-gradient/.test(current[6]);
    check(current[0] === 'light' && current[1] === 'light' && current[4] === 0 && lightSurface,
      `${pageName} light theme ${JSON.stringify(current.slice(0, 6))}`);

    await page.evaluate(() => document.querySelector('.theme-toggle-btn,.nav-theme-btn').click());
    for (let attempt = 0; attempt < 30; attempt++) {
      await page.waitForTimeout(1000);
      if (await page.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(0, 0, 0)')) break;
    }
    current = await state();
    check(current[0] === 'dark' && current[1] === 'dark' && current[3] === 'rgb(0, 0, 0)',
      `${pageName} dark theme ${JSON.stringify(current.slice(0, 4))}`);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    current = await state();
    check(current[1] === 'dark' && errors.length === 0, `${pageName} reload preserves theme`);
    await page.close();
  }

  await browser.close();
  server.close();
  if (failures) process.exit(1);
  console.log('Tema duman testi geçti.');
});
