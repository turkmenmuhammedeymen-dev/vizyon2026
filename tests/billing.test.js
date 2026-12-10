const DB={}; let seq=1; const fns={};
class PObj{constructor(c){this.className=c;this.attrs={};this.id=null;this.createdAt=null;this.updatedAt=null;}
 set(k,v){this.attrs[k]=v;return this;} increment(k,n){this._inc=this._inc||{};this._inc[k]=(this._inc[k]||0)+(n===undefined?1:n);return this;} get(k){return this.attrs[k];} setACL(){}
 async save(){ if(this._inc){Object.keys(this._inc).forEach(k=>{this.attrs[k]=(Number(this.attrs[k])||0)+this._inc[k];});this._inc=null;} if(!this.id){this.id='o'+(seq++);this.createdAt=new Date(Date.now()+seq);} this.updatedAt=new Date(); (DB[this.className]=DB[this.className]||{})[this.id]=this; return this;}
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
Q.prototype.notEqualTo=function(k,v){this.f.push(o=>o.get(k)!==v);return this;};
process.env.AETHRION_OPS_INGEST_TOKEN='x'.repeat(30);
process.env.STRIPE_SECRET_KEY='sk_test_dummy'; process.env.STRIPE_PRICE_PRO='price_pro'; process.env.STRIPE_PRICE_TEAM='price_team';
process.env.STRIPE_EVENT_SECRET='e'.repeat(32);
require(require('path').resolve(__dirname,'..','back4app','aethrion-suite.js'))({enforceRateLimitStrict:async()=>true,assertPublicHttps:async()=>{},getAPIKey:async()=>'',cleanResponse:t=>t});
const call=(n,user,p)=>fns[n]({params:p||{},user,ip:'1'});
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1;}else console.log('ok',m);};
const rej=async(pr,re,m)=>{try{await pr;ok(false,m+' (reddedilmedi)');}catch(e){ok(re.test(e.message),m+' -> '+e.message);}};
const S=global.__aethrionSuite;
// Sahte Stripe
const stripeDB={sessions:{},subs:{},charges:{}};
global.fetch=async(url)=>{const path=String(url).replace('https://api.stripe.com/v1/','');let body=null;
 const m=path.match(/^checkout\/sessions\/([^?]+)/); if(m) body=stripeDB.sessions[m[1]];
 const s=path.match(/^subscriptions\/(.+)$/); if(s) body=stripeDB.subs[decodeURIComponent(s[1])];
 const c=path.match(/^charges\/(.+)$/); if(c) body=stripeDB.charges[decodeURIComponent(c[1])];
 return {ok:!!body,status:body?200:404,json:async()=>body||{error:{type:'x'}}};};
const addSession=(id,user,plan,price,extra)=>{stripeDB.sessions[id]=Object.assign({id,client_reference_id:user.id,metadata:{user_id:user.id,plan},payment_status:'paid',status:'complete',customer:'cus_'+user.id+'_abcdefgh',subscription:{id:'sub_'+user.id+'_abcdefgh',status:'active'},line_items:{data:[{price:{id:price}}]}},extra||{});stripeDB.subs['sub_'+user.id+'_abcdefgh']={id:'sub_'+user.id+'_abcdefgh',status:'active'};};
const payRow=async u=>new Parse.Query('AethrionPayment').equalTo('user_id',u.id).first();
(async()=>{
 const u1=mkUser('b1','user','free'), u2=mkUser('b2','user','free'), u3=mkUser('b3','user','free');
 DB.User=DB._User; // sahte Parse sorgusu sınıf adını 'User' olarak arar
 // Ödeme onayı
 addSession('cs_test_aaaaaaaaaaaa',u1,'pro','price_pro');
 const r1=await call('aethrionCheckoutConfirm',u1,{sessionId:'cs_test_aaaaaaaaaaaa'}); ok(r1.plan==='pro'&&u1.get('plan')==='pro','ödeme onayı planı yükseltir');
 const r1b=await call('aethrionCheckoutConfirm',u1,{sessionId:'cs_test_aaaaaaaaaaaa'}); ok(r1b.already===true,'aynı oturum tekrar işlenmez (idempotent)');
 await rej(call('aethrionCheckoutConfirm',u2,{sessionId:'cs_test_aaaaaaaaaaaa'}),/başka bir hesaba/,'başkasının ödemesi reddedilir');
 addSession('cs_test_bbbbbbbbbbbb',u2,'pro','price_YANLIS');
 await rej(call('aethrionCheckoutConfirm',u2,{sessionId:'cs_test_bbbbbbbbbbbb'}),/tutar/,'yanlış fiyat reddedilir');
 addSession('cs_test_cccccccccccc',u2,'pro','price_pro',{payment_status:'unpaid'});
 await rej(call('aethrionCheckoutConfirm',u2,{sessionId:'cs_test_cccccccccccc'}),/tamamlanmadı/,'ödenmemiş oturum reddedilir');
 await rej(call('aethrionCheckoutConfirm',u2,{sessionId:'../etc'}),/Geçersiz/,'geçersiz oturum kimliği');
 ok(u2.get('plan')==='free','reddedilen ödeme plan vermez');
 // past_due: ek süre
 const row=await payRow(u1); const t0=new Date('2026-12-01T00:00:00Z');
 ok(await S.applyStripeStatus(row,{status:'past_due'},t0)==='past_due'&&u1.get('plan')==='pro','past_due: ilk gün plan korunur');
 ok(await S.applyStripeStatus(row,{status:'past_due'},new Date(t0.getTime()+3*86400000))==='past_due'&&u1.get('plan')==='pro','past_due: 3. gün hâlâ ek sürede');
 ok(await S.applyStripeStatus(row,{status:'active'},new Date(t0.getTime()+4*86400000))==='active'&&!row.get('past_due_since'),'ödeme düzelince süre sıfırlanır');
 await S.applyStripeStatus(row,{status:'past_due'},t0); 
 ok(await S.applyStripeStatus(row,{status:'past_due'},new Date(t0.getTime()+8*86400000))==='ended'&&u1.get('plan')==='free'&&row.get('status')==='ended','past_due: 7 günden sonra Free\'ye düşer');
 // iptal anında düşer
 addSession('cs_test_dddddddddddd',u3,'team','price_team'); await call('aethrionCheckoutConfirm',u3,{sessionId:'cs_test_dddddddddddd'});
 ok(u3.get('plan')==='team','team yükseltme');
 stripeDB.subs['sub_b3_abcdefgh'].status='canceled'; const sync=await S.billingSync(30);
 ok(u3.get('plan')==='free'&&sync.ended>=1,'iptal edilen abonelik senkronda düşer');
 // Sıralı tarama: limit 2 ile hepsi taranır
 const us=[];for(let i=0;i<5;i++){const u=mkUser('m'+i,'user','free');us.push(u);addSession('cs_test_m'+i+'xxxxxxxxx',u,'pro','price_pro');await call('aethrionCheckoutConfirm',u,{sessionId:'cs_test_m'+i+'xxxxxxxxx'});}
 us.forEach(u=>stripeDB.subs['sub_'+u.id+'_abcdefgh'].status='canceled');
 for(let k=0;k<3;k++) await S.billingSync(2);
 ok(us.every(u=>u.get('plan')==='free'),'limit 2 ile bile tüm abonelikler turlar içinde taranır');
 ok(['aethrionOrderCreate','aethrionOrderApprove','aethrionOrderReject','aethrionOrderList','aethrionMyOrders'].every(n=>typeof fns[n]==='function'),'sipariş fonksiyonları kayıtlı');
 // Webhook köprüsü
 const u4=mkUser('w1','user','free'); addSession('cs_test_wwwwwwwwwwww',u4,'pro','price_pro'); await call('aethrionCheckoutConfirm',u4,{sessionId:'cs_test_wwwwwwwwwwww'});
 const sec='e'.repeat(32), subId='sub_w1_abcdefgh';
 await rej(call('aethrionStripeEvent',null,{secret:'yanlis',eventId:'evt_12345678',type:'customer.subscription.deleted',subscriptionId:subId}),/Yetkisiz/,'webhook köprüsü yanlış sırrı reddeder');
 await rej(call('aethrionStripeEvent',null,{secret:sec,eventId:'x',type:'customer.subscription.deleted',subscriptionId:subId}),/Geçersiz/,'geçersiz olay kimliği');
 ok((await call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_ignore001',type:'foo.bar',subscriptionId:subId})).ignored===true,'bilinmeyen olay türü yok sayılır');
 stripeDB.subs[subId].status='canceled';
 const ev=await call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_cancel0001',type:'customer.subscription.deleted',subscriptionId:subId});
 ok(ev.handled===1&&u4.get('plan')==='free','abonelik silindi olayı planı düşürür');
 ok((await call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_cancel0001',type:'customer.subscription.deleted',subscriptionId:subId})).duplicate===true,'aynı olay iki kez işlenmez');
 // İtiraz (dispute): müşteriyi charge'tan öğrenir, anında düşürür
 const u5=mkUser('d1','user','free'); addSession('cs_test_dddd55555555',u5,'pro','price_pro'); await call('aethrionCheckoutConfirm',u5,{sessionId:'cs_test_dddd55555555'});
 stripeDB.charges['ch_disp00001']={id:'ch_disp00001',customer:'cus_d1_abcdefgh'};
 const dv=await call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_disp00001',type:'charge.dispute.created',chargeId:'ch_disp00001'});
 const pr5=await payRow(u5); ok(dv.handled===1&&u5.get('plan')==='free'&&pr5.get('status')==='disputed','itiraz (dispute) planı anında düşürür ve kaydı işaretler');
 // Webhook imza doğrulaması
 const crypto=require('crypto'); const W=require('../api/stripe-webhook.js')._test; const raw=Buffer.from('{"id":"evt_1","type":"x"}'); const whsec='whsec_test_secret_value'; const now=1800000000;
 const sig=(t,b)=>'t='+t+',v1='+crypto.createHmac('sha256',whsec).update(t+'.').update(b).digest('hex');
 ok(W.verifySignature(raw,sig(now,raw),whsec,now),'webhook: geçerli imza kabul');
 ok(!W.verifySignature(Buffer.from('{"id":"evt_2"}'),sig(now,raw),whsec,now),'webhook: değiştirilmiş gövde reddedilir');
 ok(!W.verifySignature(raw,sig(now-1000,raw),whsec,now),'webhook: eski zaman damgası (tekrar oynatma) reddedilir');
 ok(!W.verifySignature(raw,sig(now,raw),'whsec_baska',now),'webhook: yanlış sır reddedilir');
 ok(!W.verifySignature(raw,'',whsec,now)&&!W.verifySignature(raw,'t=1,v1=zz',whsec,now),'webhook: eksik/bozuk başlık reddedilir');
 const rc1=mkUser('r1','user','free'); addSession('cs_test_rrrr77777777',rc1,'pro','price_pro'); await call('aethrionCheckoutConfirm',rc1,{sessionId:'cs_test_rrrr77777777'}); const rsub='sub_r1_abcdefgh'; stripeDB.subs[rsub].status='canceled';
 const racer=await Promise.all([1,2,3].map(()=>call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_race000001',type:'customer.subscription.deleted',subscriptionId:rsub})));
 ok(racer.filter(x=>x.duplicate!==true).length===1&&racer.filter(x=>x.handled===1).length===1&&rc1.get('plan')==='free','eşzamanlı aynı webhook olayı yalnızca bir kez işlenir');
 const rc2=mkUser('r2','user','free'); addSession('cs_test_rrrr88888888',rc2,'pro','price_pro'); await call('aethrionCheckoutConfirm',rc2,{sessionId:'cs_test_rrrr88888888'}); const rsub2='sub_r2_abcdefgh', savedSub=stripeDB.subs[rsub2]; delete stripeDB.subs[rsub2];
 await rej(call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_retry000001',type:'customer.subscription.deleted',subscriptionId:rsub2}),/./,'Stripe doğrulaması başarısızsa olay hata verir'); stripeDB.subs[rsub2]=savedSub; savedSub.status='canceled';
 const retried=await call('aethrionStripeEvent',null,{secret:sec,eventId:'evt_retry000001',type:'customer.subscription.deleted',subscriptionId:rsub2}); ok(retried.duplicate!==true&&retried.handled===1&&rc2.get('plan')==='free','başarısız olay Stripe yeniden denediğinde işlenir (kilit takılı kalmaz)');
 const x=W.extract({id:'evt_9',type:'charge.dispute.created',data:{object:{charge:'ch_1'}}}); ok(x.chargeId==='ch_1','webhook: itirazdan charge çıkarılır');
})().catch(e=>{console.log('CRASH',e);process.exitCode=1;});
