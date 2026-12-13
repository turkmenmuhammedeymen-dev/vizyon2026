// aethrion-hud.js: RSS ayrıştırma ve beyaz liste testi
const hud = require('../back4app/aethrion-hud.js'); const assert = require('assert');
const xml = '<rss><channel><item><title><![CDATA[Merhaba &amp; <b>dünya</b>]]></title><link>https://ex.com/a</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item><item><title>Kötü</title><link>javascript:alert(1)</link></item><item><title>HTTP</title><link>http://ex.com</link></item></channel></rss>';
const items = hud.parse(xml, 'Test');
assert.strictEqual(items.length, 1, 'yalnızca https bağlantılar'); assert.strictEqual(items[0].title, 'Merhaba & dünya', 'başlık temizlenir (HTML yok)');
Object.values(hud.FEEDS).flat().forEach(f => assert(/^https:\/\//.test(f.url), 'kaynaklar https'));
console.log('ok hud server');
