// Denetim: plans.json'daki her limit sunucu kodunda (varsayılan tablo dışında) gerçekten kullanılıyor mu?
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'back4app');
const src = fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')
  .split('\n').filter(l => !/^\s*(guest|member|pro|team|beta|admin|founder):\s*\{/.test(l)).join('\n');
const keys = Object.keys(require('../plans/plans.json').plans[2].limits);
let bad = 0;
for (const k of keys) {
  const used = src.includes("'" + k + "'") || new RegExp('\\.' + k + '\\b').test(src) || new RegExp('\\b' + k + '\\s*[:=]').test(src);
  if (!used) { bad++; console.log('FAIL limit sunucuda uygulanmıyor:', k); } else console.log('ok  limit uygulanıyor:', k);
}
process.exitCode = bad ? 1 : 0;
