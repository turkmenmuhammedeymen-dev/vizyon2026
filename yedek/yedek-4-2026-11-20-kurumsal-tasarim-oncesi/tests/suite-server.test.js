const DB={}; let seq=1; const fns={};
class PObj{constructor(c){this.className=c;this.attrs={};this.id=null;this.createdAt=null;this.updatedAt=null;}
 set(k,v){this.attrs[k]=v;return this;} get(k){return this.attrs[k];} setACL(){}
 async save(){ if(!this.id){this.id='o'+(seq++);this.createdAt=new Date(Date.now()+seq);} this.updatedAt=new Date(); (DB[this.className]=DB[this.className]||{})[this.id]=this; return this;}
 async destroy(){ delete (DB[this.className]||{})[this.id]; }
 static async destroyAll(a){a.forEach(o=>delete DB[o.className][o.id]);} static async saveAll(a){for(const o of a)await o.save();}}
class Q{constructor(c){this.c=typeof c==='function'?c.name:c;this.f=[];this.lim=100;this.ord=null;}
 equalTo(k,v){this.f.push(o=>(k==='objectId'?o.id:o.get(k))===v);return this;}
 lessThanOrEqualTo(k,v){this.f.push(o=>o.get(k)<=v);return this;} lessThan(k,v){this.f.push(o=>(k==='createdAt'?o.createdAt:o.get(k))<v);return this;}
 descending(k){this.ord=[k,-1];return this;} ascending(k){this.ord=[k,1];return this;} limit(n){this.lim=n;return this;}
 _r(){let r=Object.values(DB[this.c]||{}).filter(o=>this.f.every(f=>f(o)));if(this.ord){const [k,d]=this.ord;r.sort((a,b)=>{const x=k==='createdAt'?a.createdAt:(k==='updatedAt'?a.updatedAt:a.get(k)),y=k==='createdAt'?b.createdAt:(k==='updatedAt'?b.updatedAt:b.get(k));return (x>y?1:x<y?-1:0)*d;});}return r.slice(0,this.lim);}
 async find(){return this._r();} async first(){return this._r()[0];} async count(){return this._r().length;}}
class User extends PObj{constructor(){super('_User');}}
global.Parse={Object:PObj,Query:Q,User,ACL:class{setPublicReadAccess(){}setPublicWriteAccess(){}},Cloud:{define:(n,f)=>fns[n]=f,run:async(n,p,o)=>fns[n]({params:p,user:null,ip:'x'})}};
Parse.User=User; Q.prototype.constructor=Q;
const mkUser=(id,role,plan)=>{const u=new User();u.id=id;u.set('role',role);u.set('plan',plan);u.set('email',id+'@x.com');(DB._User=DB._User||{})[id]=u;return u;};
fns.superAI=async r=>({reply: r.params.prompt.indexOf('Mini uygulama')>-1||r.params.prompt.indexOf('Tek dosyalık')>-1?'```html\n<!doctype html><html><head></head><body><h1>Sayaç</h1><script>var n=0;</script><iframe src=x></iframe>'+'x'.repeat(80)+'</body></html>\n```':(r.params.prompt.indexOf('toplantı')>-1?'{"summary":"Özet","decisions":["a"],"actions":[{"owner":"Ali","task":"t","due":""}],"questions":[]}':'Merhaba yanıt metni burada'),model:'m',provider:'p'});
process.env.AETHRION_OPS_INGEST_TOKEN='x'.repeat(30);
require(require('path').resolve(__dirname,'..','back4app','aethrion-suite.js'))({enforceRateLimitStrict:async()=>true,assertPublicHttps:async u=>{if(!/^https:/.test(u))throw new Error('https');},getAPIKey:async()=>'',cleanResponse:t=>t});
const call=(n,user,p)=>fns[n]({params:p||{},user,ip:'1'});
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1;}else console.log('ok',m);};
const rej=async(pr,re,m)=>{try{await pr;ok(false,m+' (reddedilmedi)');}catch(e){ok(re.test(e.message),m+' -> '+e.message);}};
(async()=>{
 const free=mkUser('u1','user','free'), pro=mkUser('u2','user','pro'), adm=mkUser('u3','admin','free'), fnd=mkUser('u4','founder','free');
 await rej(call('aethrionMemoryList',null),/Giriş/,'misafir hafıza');
 await call('aethrionMemorySave',free,{text:'Adım Ali, kısa cevap sever'});
 await rej(call('aethrionMemorySave',free,{text:'kart 4111 1111 1111 1111'}),/kaydedilmez/,'gizli veri reddi');
 const l=await call('aethrionMemoryList',free); ok(l.items.length===1,'hafıza listesi');
 const mp=fns.aethrionMemorySave; for(let i=0;i<49;i++) await call('aethrionMemorySave',free,{text:'not numarasi '+i});
 await rej(call('aethrionMemorySave',free,{text:'bir fazla not'}),/limit/i,'üye hafıza limiti 50');
 await call('aethrionMemorySave',pro,{text:'pro notu burada'}); ok((await call('aethrionMemoryList',pro)).limit===500,'pro limiti 500');
 const pre=await global.__aethrionSuite.chatPre({user:pro,message:'selam',model:'auto'}); ok(/pro notu/.test(pre.prefix),'bağlam öneki');
 const cmd=await global.__aethrionSuite.chatPre({user:pro,message:'hatırla: kahveyi sade içerim'}); ok(/Hafızaya/.test(cmd.reply),'hatırla komutu');
 await call('aethrionPrefsSet',free,{privacy:true}); const pp=await global.__aethrionSuite.chatPre({user:free,message:'selam'}); ok(pp.privacy&&/^ollama:/.test(pp.model),'özel mod yerel model');
 await call('aethrionPrefsSet',free,{privacy:false,smartRoute:true,personaId:'analist'}); ok(/Veri Analisti/.test((await global.__aethrionSuite.chatPre({user:free,message:'x'})).prefix),'persona önekte');
 await rej(call('aethrionPrefsSet',free,{personaId:'yok'}),/bulunamadı/,'olmayan şablon');
 // şablon
 await call('aethrionTemplateSave',free,{name:'Benim',prompt:'Kısa cevap ver her zaman lütfen'}); ok((await call('aethrionTemplateList',free)).custom.length===1,'şablon kaydı');
 await call('aethrionTemplateSave',adm,{name:'Yetkili',prompt:'Yönetici şablonu talimatı burada'});
 await call('aethrionAdminPolicySet',adm,{templateCreators:'pro',overrides:{member:{templates:1}}});
 await rej(call('aethrionTemplateSave',free,{name:'Yeni2',prompt:'başka bir talimat metni var'}),/kısıtlandı/,'oluşturma izni pro+');
 await call('aethrionTemplateSave',pro,{name:'ProŞablon',prompt:'pro için şablon talimat metni'}); ok(true,'pro şablon oluşturabilir');
 await rej(call('aethrionAdminPolicySet',free,{}),/kurucu veya admin/,'üye politika değiştiremez');
 ok((await call('aethrionSuiteMe',free)).limits.templates===1,'politika limiti uygulanır');
 // görev
 await rej(call('aethrionTaskSave',free,{type:'ai',title:'Gün',prompt:'Günlük özet yaz',everyMin:30}),/en az/,'üye sıklık alt sınırı');
 const t=await call('aethrionTaskSave',free,{type:'ai',title:'Günlük',prompt:'Günlük özet yaz',everyMin:360}); ok(t.item.id,'görev kaydı');
 await call('aethrionTaskSave',free,{type:'ai',title:'Günlük2',prompt:'Günlük özet yaz',everyMin:360});
 await rej(call('aethrionTaskSave',free,{type:'ai',title:'Günlük3',prompt:'Günlük özet yaz',everyMin:360}),/limitine/,'görev limiti 2');
 await rej(call('aethrionTaskSave',free,{type:'watch',title:'Web',url:'http://a.com',everyMin:60}),/https/,'izleme https şart');
 const run=await call('aethrionTaskRunNow',free,{id:t.item.id}); ok(run.status==='ok','görev çalıştı');
 ok((await call('aethrionNoticeList',free)).unread>=1,'bildirim oluştu');
 await rej(call('aethrionTaskRunNow',pro,{id:t.item.id}),/bulunamadı/,'başkasının görevi');
 // tick
 await rej(call('aethrionSuiteTick',null,{token:'yanlis'}),/Yetkisiz/,'tick yetkisiz');
 const tick=await call('aethrionSuiteTick',null,{token:'x'.repeat(30)}); ok(tick.success,'tick ok');
 // onay
 const ap=await call('aethrionApprovalCreate',free,{title:'Dosyayı sil',risk:'high'}); const d=await call('aethrionApprovalDecide',free,{id:ap.item.id,decision:'approved'}); ok(d.item.status==='approved','onay');
 await rej(call('aethrionApprovalDecide',free,{id:ap.item.id,decision:'rejected'}),/zaten/,'çift karar');
 await rej(call('aethrionApprovalDecide',pro,{id:ap.item.id,decision:'approved'}),/bulunamadı/,'başkasının onayı');
 ok((await call('aethrionActivityList',free)).items.length>0,'denetim günlüğü');
 ok((await call('aethrionActivityList',free,{scope:'all'})).items.every(i=>i.user===undefined),'üye scope=all kullanamaz');
 // mini app
 const g=await call('aethrionMiniAppGenerate',pro,{prompt:'basit bir sayaç uygulaması yap'}); ok(/Content-Security-Policy/.test(g.html)&&!/<iframe/i.test(g.html),'mini app CSP + iframe temiz');
 await rej(call('aethrionMiniAppSave',pro,{title:'xy',html:'<p>merhaba</p>'}),/geçerli/,'geçersiz html');
 await call('aethrionMiniAppSave',pro,{title:'Sayaç',html:g.html}); ok((await call('aethrionMiniAppList',pro)).items.length===1,'mini app kaydı');
 // kredi sınırı
 const small=mkUser('u9','user','free'); await call('aethrionAdminPolicySet',adm,{overrides:{member:{aiCredits:2}}});
 await call('aethrionMiniAppGenerate',small,{prompt:'basit bir sayaç uygulaması yap'});
 await rej(call('aethrionMiniAppGenerate',small,{prompt:'başka bir uygulama yap lütfen'}),/kredin doldu/,'günlük kredi limiti');
 // toplantı
 const m=await call('aethrionMeetingSummarize',pro,{transcript:'Ali yarın raporu bitirecek. Ayşe bütçeyi onayladı. Toplantı toplantı notları burada.'}); ok(m.result.actions.length===1,'toplantı özeti');
 // MCP
 await rej(call('aethrionMcpProxy',free,{op:'tools',url:'https://a.com/mcp'}),/Pro, Takım/,'MCP üyeye kapalı');
 await rej(call('aethrionMcpProxy',pro,{op:'call',url:'https://a.com/mcp',name:'x'}),/onay/,'MCP onaysız çağrı');
 await rej(call('aethrionMcpProxy',pro,{op:'tools',url:'http://a.com/mcp'}),/https/,'MCP http reddi');
 // ödeme
 const bs=await call('aethrionBillingStatus',free); ok(bs.configured===false,'ödeme yapılandırılmamış durumu');
 await rej(call('aethrionCheckoutCreate',free,{plan:'pro',origin:'https://x.com'}),/yapılandırılmadı/,'checkout anahtarsız');
 await rej(call('aethrionCheckoutCreate',adm,{plan:'pro',origin:'https://x.com'}),/Yönetici/,'admin ödeme yok');
 const st=await call('aethrionAdminSuiteStats',fnd); ok(st.counts.AethrionMemory>0,'yönetici istatistik');
 const S=global.__aethrionSuite; ok(S.formEncode({a:[{b:1}],c:{d:2}})==='a%5B0%5D%5Bb%5D=1&c%5Bd%5D=2','stripe form kodlama');
 ok(S.parseRpc('event: message\ndata: {"id":2,"result":{"x":1}}\n\n','text/event-stream',2).result.x===1,'MCP SSE ayrıştırma');
 ok(S.complexity('bu kodu debug et')==='code','karmaşıklık sınıfı');
})().catch(e=>{console.log('CRASH',e);process.exitCode=1;});
