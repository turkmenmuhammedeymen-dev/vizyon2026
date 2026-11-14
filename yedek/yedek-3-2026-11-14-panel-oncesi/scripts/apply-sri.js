#!/usr/bin/env node
/* Adds integrity + crossorigin to pinned CDN <script>/<link> tags. Needs network (run in CI).
   Only exact-version URLs are touched. A tag is left unchanged if the download fails. */
const fs = require('fs'), crypto = require('crypto'), https = require('https');
function get(u, n = 0) { return new Promise((res, rej) => https.get(u, r => {
  if ([301, 302].includes(r.statusCode) && n < 3) return res(get(new URL(r.headers.location, u).href, n + 1));
  if (r.statusCode !== 200) return rej(new Error(u + ' ' + r.statusCode));
  const c = []; r.on('data', d => c.push(d)); r.on('end', () => res(Buffer.concat(c)));
}).on('error', rej)); }
const re = /<(script|link)\b([^>]*?)(src|href)="(https:\/\/(?:cdn\.jsdelivr\.net\/(?:npm\/[^"@]+@\d[^"]*|gh\/[^"@]+@[0-9a-f]{40}[^"]*)|cdnjs\.cloudflare\.com\/ajax\/libs\/[^"]+\/\d[^"]*))"([^>]*)>/g;
(async () => {
  const cache = {}; let changed = 0;
  for (const f of fs.readdirSync('.').filter(x => x.endsWith('.html'))) {
    let s = fs.readFileSync(f, 'utf8'), out = s, m; re.lastIndex = 0; const hits = [];
    while ((m = re.exec(s))) hits.push(m);
    for (const h of hits) {
      const tag = h[0], url = h[4];
      if (/integrity=/.test(tag)) continue;
      try {
        cache[url] = cache[url] || 'sha384-' + crypto.createHash('sha384').update(await get(url)).digest('base64');
        let nt = tag.replace(/>$/, ` integrity="${cache[url]}"` + (/crossorigin/.test(tag) ? '' : ' crossorigin="anonymous"') + '>');
        out = out.replace(tag, nt); changed++;
      } catch (e) { console.warn('skip', url, e.message); }
    }
    if (out !== s) fs.writeFileSync(f, out);
  }
  console.log('tags updated:', changed);
})();
