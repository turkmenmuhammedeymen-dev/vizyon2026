/*
 * AETHRION JARVIS Komuta Merkezi — sunucu tarafı: haber akışı (RSS) vekili.
 * Tarayıcı RSS'e CORS yüzünden doğrudan ulaşamaz; bu işlev yalnızca BEYAZ LİSTEDEKİ haber kaynaklarını çeker, 5 dakika önbellekler,
 * hız sınırı uygular ve yalnızca başlık/bağlantı/tarih döndürür (HTML yok). Kullanıcıdan URL kabul edilmez (SSRF yok).
 */
'use strict';
const FEEDS = {
  genel: [
    { name: 'BBC Türkçe', url: 'https://feeds.bbci.co.uk/turkce/rss.xml' },
    { name: 'DW Türkçe', url: 'https://rss.dw.com/rdf/rss-tur-all' },
    { name: 'TRT Haber', url: 'https://www.trthaber.com/sondakika.rss' }
  ],
  teknoloji: [
    { name: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' }
  ],
  dunya: [
    { name: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' }
  ]
};
const CACHE = new Map(), TTL = 5 * 60 * 1000;
const dec = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n))).replace(/\s+/g, ' ').trim();
function parse(xml, source) {
  const out = [], re = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi; let m;
  while ((m = re.exec(xml)) && out.length < 12) {
    const b = m[0], t = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(b) || [])[1], l = (/<link[^>]*>([\s\S]*?)<\/link>/i.exec(b) || /<link[^>]*href="([^"]+)"/i.exec(b) || [])[1], d = (/<(?:pubDate|dc:date|published|updated)[^>]*>([\s\S]*?)<\//i.exec(b) || [])[1];
    const title = dec(t).slice(0, 220), link = dec(l); if (!title || !/^https:\/\//i.test(link)) continue;
    const ts = Date.parse(dec(d)); out.push({ title, link, source, at: isFinite(ts) ? new Date(ts).toISOString() : null });
  }
  return out;
}
async function pull(f) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 6000);
  try { const r = await fetch(f.url, { signal: ctl.signal, headers: { 'User-Agent': 'AETHRION-JARVIS/1.0', Accept: 'application/rss+xml, application/xml, text/xml' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return parse((await r.text()).slice(0, 600000), f.name); } finally { clearTimeout(to); }
}
module.exports = function installAethrionHud(S) {
  S = S || {};
  Parse.Cloud.define('aeHudNews', async request => {
    const u = request.user; if (!u) throw new Error('Giriş yapmalısınız!');
    if (S.enforceRateLimitStrict) await S.enforceRateLimitStrict((S.rateLimitKey || ((s, i) => s + ':' + i))('aehud-news', u.id), 20, 60000);
    const cat = FEEDS[String((request.params || {}).category || 'genel')] ? String(request.params.category) : 'genel', hit = CACHE.get(cat);
    if (hit && Date.now() - hit.t < TTL) return { items: hit.items, cached: true, category: cat };
    const res = await Promise.allSettled(FEEDS[cat].map(pull)), items = [];
    res.forEach(r => { if (r.status === 'fulfilled') items.push(...r.value); });
    items.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
    if (!items.length) throw new Error('Haber kaynaklarına şu an ulaşılamıyor.');
    const top = items.slice(0, 24); CACHE.set(cat, { t: Date.now(), items: top });
    return { items: top, cached: false, category: cat };
  });
};
module.exports.FEEDS = FEEDS; module.exports.parse = parse;
