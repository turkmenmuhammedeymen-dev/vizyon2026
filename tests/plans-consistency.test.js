// plans/plans.json, Cloud Code'daki DEFAULT_LIMITS ile birebir aynı olmalı.
const fs=require('fs');const path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','back4app','aethrion-suite.js'),'utf8');
const a=src.indexOf('const DEFAULT_LIMITS = {'), b=src.indexOf('};',a)+2; const BIG=1e9;
const code=eval('('+src.slice(a+'const DEFAULT_LIMITS = '.length,b-1)+')');
const plans=JSON.parse(fs.readFileSync(path.join(__dirname,'..','plans','plans.json'),'utf8')).plans;
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}else console.log('ok',m);};
for(const p of plans) ok(JSON.stringify(p.limits)===JSON.stringify(code[p.tier]),'plans.json '+p.id+' = DEFAULT_LIMITS.'+p.tier);
ok(plans.map(p=>p.tier).join()==='member,pro,team','paket sırası üye < pro < takım');
ok(plans.filter(p=>p.id!=='free').every(p=>p.price===null),'ücretli paketlerde fiyat yok');
process.exitCode=bad?1:0;
