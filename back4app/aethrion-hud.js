/*
 * AETHRION JARVIS Komuta Merkezi — sunucu tarafı: haber akışı (RSS) vekili.
 * Tarayıcı RSS'e CORS yüzünden doğrudan ulaşamaz; bu işlev yalnızca BEYAZ LİSTEDEKİ haber kaynaklarını çeker, 5 dakika önbellekler,
 * hız sınırı uygular ve yalnızca başlık/bağlantı/tarih döndürür (HTML yok). Kullanıcıdan URL kabul edilmez (SSRF yok).
 */
'use strict';
const F = (name, url) => ({ name, url });
const FEEDS = {
  genel: [
    F('BBC Türkçe', 'https://feeds.bbci.co.uk/turkce/rss.xml'), F('DW Türkçe', 'https://rss.dw.com/rdf/rss-tur-all'),
    F('TRT Haber', 'https://www.trthaber.com/sondakika.rss'), F('Anadolu Ajansı', 'https://www.aa.com.tr/tr/rss/default?cat=guncel'),
    F('NTV', 'https://www.ntv.com.tr/gundem.rss'), F('CNN Türk', 'https://www.cnnturk.com/feed/rss/all/news'),
    F('Habertürk', 'https://www.haberturk.com/rss'), F('Hürriyet', 'https://www.hurriyet.com.tr/rss/anasayfa'),
    F('Cumhuriyet', 'https://www.cumhuriyet.com.tr/rss/son_dakika.xml'), F('Sözcü', 'https://www.sozcu.com.tr/feed/'),
    F('Euronews Türkçe', 'https://tr.euronews.com/rss'), F('Independent Türkçe', 'https://www.indyturk.com/rss.xml'),
    F('Bianet', 'https://bianet.org/rss/bianet')
  ],
  dunya: [
    F('BBC World', 'https://feeds.bbci.co.uk/news/world/rss.xml'), F('The Guardian World', 'https://www.theguardian.com/world/rss'),
    F('NYT World', 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml'), F('Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml'),
    F('France 24', 'https://www.france24.com/en/rss'), F('NPR', 'https://feeds.npr.org/1001/rss.xml'), F('DW English', 'https://rss.dw.com/rdf/rss-en-all')
  ],
  teknoloji: [
    F('BBC Technology', 'https://feeds.bbci.co.uk/news/technology/rss.xml'), F('TechCrunch', 'https://techcrunch.com/feed/'),
    F('The Verge', 'https://www.theverge.com/rss/index.xml'), F('Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index'),
    F('Hacker News', 'https://hnrss.org/frontpage'), F('Webtekno', 'https://www.webtekno.com/rss.xml'), F('ShiftDelete', 'https://shiftdelete.net/feed')
  ]
};
const ALL_FEEDS = [].concat(FEEDS.genel, FEEDS.dunya, FEEDS.teknoloji);
const TCMB = 'https://www.tcmb.gov.tr/kurlar/';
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
    const q = String((request.params || {}).category || 'genel'), cat = (q === 'hepsi' || FEEDS[q]) ? q : 'genel', hit = CACHE.get(cat);
    if (hit && Date.now() - hit.t < TTL) return Object.assign({ cached: true, category: cat }, hit.v);
    const list = cat === 'hepsi' ? ALL_FEEDS : FEEDS[cat];
    const res = await Promise.allSettled(list.map(pull)), items = []; let ok = 0;
    res.forEach(r => { if (r.status === 'fulfilled' && r.value.length) { ok++; items.push(...r.value); } });
    items.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
    if (!items.length) throw new Error('Haber kaynaklarına şu an ulaşılamıyor.');
    const v = { items: items.slice(0, 40), sources: { reachable: ok, total: list.length } }; CACHE.set(cat, { t: Date.now(), v });
    return Object.assign({ cached: false, category: cat }, v);
  });
  Parse.Cloud.define('aeHudMarkets', async request => {
    const u = request.user; if (!u) throw new Error('Giriş yapmalısınız!');
    if (S.enforceRateLimitStrict) await S.enforceRateLimitStrict((S.rateLimitKey || ((s, i) => s + ':' + i))('aehud-mkt', u.id), 20, 60000);
    const hit = CACHE.get('mkt'); if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.v;
    const get = async url => { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 6000); try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) return null; return await r.text(); } finally { clearTimeout(to); } };
    // bugün + önceki iş günleri (en fazla 6 gün geri) — son iki yayını bul
    const found = []; const now = new Date();
    for (let i = 0; i < 7 && found.length < 2; i++) {
      const d = new Date(now.getTime() - i * 86400000); const y = d.getUTCFullYear(), mo = String(d.getUTCMonth() + 1).padStart(2, '0'), da = String(d.getUTCDate()).padStart(2, '0');
      const url = i === 0 ? TCMB + 'today.xml' : TCMB + y + mo + '/' + da + mo + y + '.xml';
      let x = null; try { x = await get(url); } catch (_) {}
      if (x && /<Currency/.test(x)) { const t = (/Tarih="([^"]+)"/.exec(x) || [])[1] || ''; if (!found.some(f => f.date === t)) found.push({ date: t, xml: x }); }
    }
    if (!found.length) throw new Error('Piyasa verisine şu an ulaşılamıyor.');
    const rate = (xml, code) => { const m = new RegExp('<Currency[^>]*Kod="' + code + '"[\\s\\S]*?<ForexSelling>([\\d.]+)</ForexSelling>').exec(xml); const n = m ? Number(m[1]) : NaN; return isFinite(n) ? n : null; };
    const rows = ['USD', 'EUR', 'GBP'].map(c => { const a = rate(found[0].xml, c), b = found[1] ? rate(found[1].xml, c) : null; return { code: c, rate: a, changePct: (a && b) ? Math.round((a - b) / b * 10000) / 100 : null }; }).filter(r => r.rate);
    const v = { source: 'TCMB', date: found[0].date, rows }; CACHE.set('mkt', { t: Date.now(), v }); return v;
  });
};
module.exports.FEEDS = FEEDS; module.exports.ALL_FEEDS = ALL_FEEDS; module.exports.parse = parse;
