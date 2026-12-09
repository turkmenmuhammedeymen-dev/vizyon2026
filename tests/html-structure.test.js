const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function readPage(name) {
  return fs.readFileSync(path.join(root, name), 'utf8');
}

function documentTags(source) {
  const markup = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1\s*>/gi, (_, tag, attrs) => `<${tag}${attrs}></${tag}>`);

  return [...markup.matchAll(/<\/?([a-z][a-z0-9:-]*)\b[^>]*>/gi)].map((match) => ({
    name: match[1].toLowerCase(),
    closing: match[0].startsWith('</')
  }));
}

function assertDocumentShell(name) {
  const tags = documentTags(readPage(name));
  for (const tag of ['html', 'head', 'body']) {
    assert.equal(tags.filter((entry) => entry.name === tag && !entry.closing).length, 1, `${name} has one <${tag}>`);
    assert.equal(tags.filter((entry) => entry.name === tag && entry.closing).length, 1, `${name} has one </${tag}>`);
  }

  const bodyClose = tags.findIndex((entry) => entry.name === 'body' && entry.closing);
  assert.deepEqual(tags.slice(bodyClose + 1), [{ name: 'html', closing: true }], `${name} ends with </body></html>`);
}

function assertHeadMetadata(name, tagNames) {
  const source = readPage(name);
  const headStart = source.search(/<head\b[^>]*>/i);
  const headEnd = source.search(/<\/head\s*>/i);
  const bodyStart = source.search(/<body\b[^>]*>/i);

  assert.ok(headStart >= 0 && headEnd > headStart && bodyStart > headEnd, `${name} has a correctly ordered head and body`);
  const tags = new RegExp(`<(${tagNames.join('|')})\\b`, 'gi');
  for (const match of source.matchAll(tags)) {
    assert.ok(match.index > headStart && match.index < headEnd, `${name} keeps head metadata inside <head>`);
  }
}

test('homepage scripts and styles remain inside a single document body', () => {
  const source = readPage('index.html');
  assertDocumentShell('index.html');
  assert.ok(source.indexOf('<body') < source.indexOf('AETHRION auth click guard'));
  assert.ok(source.indexOf('AETHRION auth click guard') < source.lastIndexOf('</body>'));
  assert.match(source, /<script defer src=["']\.\/app\.js\b/i);
});

test('Bana Öğret metadata stays inside the document head', () => {
  assertHeadMetadata('bana-ogret.html', ['meta', 'title']);
});

test('legal page metadata is valid and document closures are unique', () => {
  const source = readPage('kullanici-sozlesmesi.html');
  assertDocumentShell('kullanici-sozlesmesi.html');
  assertHeadMetadata('kullanici-sozlesmesi.html', ['meta', 'title']);
  const head = source.slice(source.search(/<head\b/i), source.search(/<\/head\s*>/i));
  assert.match(head, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/i);
  assert.match(head, /<script type="application\/ld\+json">/i);
  assert.doesNotMatch(source, /<scrip(?!t\b)/i);

  const jsonLd = source.match(/<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script\s*>/i);
  assert.ok(jsonLd, 'legal page has WebPage JSON-LD');
  const page = JSON.parse(jsonLd[1]);
  assert.equal(page['@type'], 'WebPage');
  assert.equal(page.url, 'https://www.aethrion.dev/kullanici-sozlesmesi.html');
  assert.equal(page.publisher.logo.url, 'https://www.aethrion.dev/logo.svg');
});

test('cookie policy page keeps a valid document shell', () => {
  assertDocumentShell('cerez-politikasi.html');
});
