#!/usr/bin/env node
'use strict';
// vercel.json içinde zorunlu güvenlik başlıklarını doğrular.
const fs = require('fs');
const cfg = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
const all = {};
for (const rule of cfg.headers || []) if (rule.source === '/(.*)') for (const h of rule.headers) all[h.key.toLowerCase()] = h.value;
const need = ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy', 'content-security-policy'];
const miss = need.filter(k => !all[k]);
const errs = miss.map(k => 'EKSİK başlık: ' + k);
const csp = all['content-security-policy'] || '';
for (const d of ["object-src 'none'", "base-uri 'self'", 'frame-ancestors']) if (csp && !csp.includes(d)) errs.push('CSP içinde yok: ' + d);
if (/max-age=(\d+)/.test(all['strict-transport-security'] || '') && Number(RegExp.$1) < 31536000) errs.push('HSTS max-age en az 1 yıl olmalı');
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('Güvenlik başlıkları tamam.');
