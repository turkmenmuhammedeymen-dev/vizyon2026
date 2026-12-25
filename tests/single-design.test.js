// Tek tasarım (Klasik): ULTRA ve tasarım seçici kaldırıldı.
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.resolve(__dirname, '..');
for (const f of ['aethrion-ultra.js', 'aethrion-ultra.css', 'aethrion-design.js']) assert(!fs.existsSync(path.join(R, f)), f + ' hâlâ var');
let n = 0;
for (const f of fs.readdirSync(R)) if (/\.html$/.test(f)) { const s = fs.readFileSync(path.join(R, f), 'utf8'); assert(!/aethrion-ultra|aethrion-design|ULTRA_CFG|aethrion_design/.test(s), f + ' eski tasarım seçicisine başvuruyor'); n++; }
console.log('Tek tasarım testi geçti (' + n + ' sayfa).');
