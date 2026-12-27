// superAI: seçilen model (ör. Ollama) yanıt vermezse 28 modelin geri kalanı yarışır; ilk geçerli yanıt kazanır.
const defs={};const runs=[];
global.Parse={Cloud:{define:(n,f)=>{defs[n]=f},beforeSave(){},beforeDelete(){},afterSave(){},afterDelete(){},beforeFind(){},job(){},run:async(n,p)=>{runs.push(n+(p&&p.model?':'+p.model:''));return await mock(n,p)}},Object:{extend:()=>function(){}},Query:function(){},User:{},Error:function(){},File:function(){}};
global.Parse.Object.extend=()=>function(){};
let mock;
try{let src=require('fs').readFileSync(''+__dirname+'/../back4app/main.js','utf8').replace('await enforceRateLimitStrict(_rlkSuperAI, 30, 60 * 1000);','').replace(/async function getAPIKey\(/,'async function getAPIKey_orig(')+'\nasync function getAPIKey(){return "k"}';const m=new (require('module'))(''+__dirname+'/../back4app/x.js');m.filename=require('path').join(__dirname,'..','back4app','x.js')+__dirname+'/../back4app/x.js';m.paths=require('module')._nodeModulePaths(''+__dirname+'/../back4app');m._compile(src,''+__dirname+'/../back4app/x.js')}catch(e){console.log('LOAD',e.message.slice(0,120))}


const assert=require('assert');
let KEYS={}; let calls=[]; let behave={};
mock=async(n,p)=>{ calls.push(n+(p&&p.model?':'+p.model:'')); if(behave[n]) return behave[n](p); return new Promise(()=>{}); };
const ok=(t)=>async()=>t;
const run=async(params)=>{calls=[];return await defs.superAI({params:Object.assign({prompt:'merhaba nasılsın bugün',includeMetadata:true},params),master:true,ip:'1.1.1.1'});};
const origFetch=global.fetch;
(async()=>{
  global.fetch=async()=>{throw new Error('Space kapalı')};
  // 1) manuel seçim: yalnız o model; başarılı -> gerçek provider/model
  behave={callLocalLlama:async(p)=>'Ollama '+p.model+' yanıtı burada, merhaba!'};
  let r=await run({model:'ollama:qwen3:4b'});
  assert(r.provider==='ollama'&&r.model==='qwen3:4b'&&!r.error&&r.fallback===false&&r.routing==='manual',JSON.stringify(r));
  assert(calls.length===1,'manuel seçimde yalnız bir sağlayıcı çağrılmalı: '+calls);
  // 2) manuel seçim başarısız -> gerçek hata, başka modelin yanıtı değil
  behave={callLocalLlama:async()=>{throw new Error('gateway yok')},callGroq:ok('Groq cevabı: sessizce geçmemeli')};
  r=await run({model:'ollama:qwen3:4b'});
  assert(r.error===true&&r.model==='qwen3:4b'&&!/Groq/.test(r.reply)&&calls.length===1,JSON.stringify(r)+calls);
  // 3) hata sınıfları
  behave={callNvidiaNIM:async()=>{throw new Error('HTTP 429 quota')}};
  r=await run({model:'meta/llama-3.1-8b-instruct'}); assert(r.errorClass==='quota'&&r.provider==='nvidia-nim',JSON.stringify(r));
  behave={callNvidiaNIM:async()=>{throw new Error('HTTP 401 unauthorized')}};
  r=await run({model:'meta/llama-3.1-8b-instruct'}); assert(r.errorClass==='auth',JSON.stringify(r));
  behave={callNvidiaNIM:async()=>''};
  r=await run({model:'meta/llama-3.1-8b-instruct'}); assert(r.errorClass==='invalid'&&r.error,JSON.stringify(r));
  behave={callNvidiaNIM:async()=>{const e=new Error('x');e.code='AETHRION_PROVIDER_TIMEOUT';throw e}};
  r=await run({model:'meta/llama-3.1-8b-instruct'}); assert(r.errorClass==='timeout',JSON.stringify(r));
  behave={callNvidiaNIM:async(p)=>'NVIDIA '+p.model+' cevabı hazır, merhaba!'};
  r=await run({model:'meta/llama-3.3-70b-instruct'}); assert(r.provider==='nvidia-nim'&&r.model==='meta/llama-3.3-70b-instruct'&&!r.error,JSON.stringify(r));
  // 4) bilinmeyen/eski model: sessizce auto'ya düşmez
  r=await run({model:'eski-model-xyz'}); assert(r.error&&r.errorClass==='invalid'&&calls.length===0,JSON.stringify(r)+calls);
  // 5) özel mod: dış sağlayıcı seçimi engellenir, HF/bulut çağrılmaz
  let fetched=0; global.fetch=async()=>{fetched++;throw new Error('x')};
  behave={callNvidiaNIM:ok('NVIDIA dışarı gitti, olmamalı'),callGroq:ok('Groq dışarı gitti, olmamalı')};
  r=await run({model:'meta/llama-3.1-8b-instruct',_privacy:true}); assert(r.error&&r.errorClass==='blocked'&&calls.length===0,JSON.stringify(r)+calls);
  r=await run({model:'auto',_privacy:true}); assert(r.error&&r.private&&!/Groq|NVIDIA/.test(r.reply)&&fetched===0&&!calls.some(c=>!/callLocalLlama/.test(c)),JSON.stringify(r)+calls+fetched);
  behave={callLocalLlama:async(p)=>'Yerel '+p.model+' özel yanıt hazır, merhaba'};
  r=await run({model:'auto',_privacy:true}); assert(!r.error&&r.provider==='ollama'&&r.private&&fetched===0,JSON.stringify(r));
  // 6) otomatik: Space düşer -> sonraki sağlayıcı, fallback bayrağı + sebep
  global.fetch=async()=>{throw new Error('Space kapalı')};
  behave={callGroq:async()=>'Groq cevabı: otomatik yedek çalıştı, merhaba!'};
  r=await run({model:'auto'}); assert(r.provider==='cloud-api'&&r.fallback===true&&r.routing==='auto'&&r.fallbackReason,JSON.stringify(r));
  // 7) otomatik yönlendirme tercihi (_autoRouted) başarısızsa normal otomatiğe düşer
  behave={callLocalLlama:async()=>{throw new Error('gateway yok')},callGroq:ok('Groq cevabı: yönlendirme yedeği, merhaba!')};
  r=await run({model:'ollama:qwen2.5:3b',_autoRouted:true}); assert(!r.error&&r.provider==='cloud-api',JSON.stringify(r));
  // 8) hepsi başarısız -> gerçek hata, sonsuz döngü yok
  behave={}; const t=Date.now();
  r=await Promise.race([run({model:'auto'}),new Promise(res=>setTimeout(()=>res('ZAMAN'),60000))]); assert(r!=='ZAMAN'&&r.error&&r.errorClass,JSON.stringify(r));
  global.fetch=origFetch;
  console.log('superAI strict-routing testleri geçti (mock; gerçek sağlayıcı çağrısı YOK) '+(Date.now()-t)+' ms');
  process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
