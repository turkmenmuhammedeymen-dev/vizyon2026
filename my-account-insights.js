/* AETHRION — Personal Account Insights UI. Tracks navigation identifiers only; never captures text fields or passwords. */
(function(){
'use strict';
var CFG = {"site":"aethrion","label":"AETHRION","readFn":"aethrionGetMyAccountInsights","writeFn":"aethrionRecordMyAccountActivity","healthFn":"aethrionAccountSiteHealth","linkFn":"emsyllisGetLinkedIdentity"};
var labels = {page_view:'Sayfa görüntüleme',feature_open:'Özellik açma'};
var lastFeature = '';
function currentUser(){
 try { return window.Parse && Parse.User && (Parse.User.current ? Parse.User.current() : null); } catch(e){ return null; }
}
function cloud(name,params){ if(!window.Parse || !Parse.Cloud || !Parse.Cloud.run) return Promise.reject(new Error('Hesap servisi hazır değil.')); return Parse.Cloud.run(name,params||{}); }
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;}
function style(){
 if(document.getElementById('my-account-insights-style'))return;
 var s=el('style');s.id='my-account-insights-style';s.textContent=`
 #myAccountInsightsLauncher{border:1px solid rgba(76,179,161,.35);background:linear-gradient(135deg,#06221d,#11312c);color:#ebf8f4;border-radius:12px;padding:10px 15px;font:600 13px/1.3 system-ui;cursor:pointer;box-shadow:0 8px 28px rgba(5,13,12,.22)}
 #myAccountInsightsOverlay{position:fixed;inset:0;z-index:2147483600;background:rgba(0,10,7,.78);backdrop-filter:blur(12px);display:none;align-items:center;justify-content:center;padding:16px;color:#e8f7f4;font:14px/1.5 system-ui}
 #myAccountInsightsOverlay.open{display:flex}
 #myAccountInsightsPanel{width:min(920px,100%);max-height:90vh;overflow:auto;background:#021914;border:1px solid rgba(119,189,175,.24);border-radius:22px;padding:22px;box-shadow:0 24px 90px rgba(5,13,12,.48)}
 #myAccountInsightsPanel h2{margin:4px 0 16px;font-size:24px}#myAccountInsightsPanel h3{font-size:15px;margin:0 0 10px}
 .mai-muted{color:#8eb3ab;font-size:12px}.mai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:16px 0}
 .mai-card{background:#072420;border:1px solid rgba(119,189,175,.16);border-radius:14px;padding:14px;min-width:0}.mai-card strong{display:block;font-size:19px;overflow-wrap:anywhere}.mai-card span{color:#8eb3ab;font-size:12px}
 .mai-row{display:flex;justify-content:space-between;gap:14px;padding:10px 0;border-bottom:1px solid rgba(119,189,175,.12)}.mai-row span:last-child{text-align:right;color:#aecfc8}
 .mai-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.mai-close{border:1px solid #224f48;background:#0b2a25;color:white;border-radius:10px;padding:8px 12px;cursor:pointer}
 .mai-status{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:20px;background:#193b33;color:#9af0ce;font-size:12px}.mai-status.bad{background:#43251e;color:#ffc1a9}
 .mai-section{margin-top:18px}.mai-empty{padding:14px;border:1px dashed #315951;border-radius:12px;color:#9fbdb7}
 @media(max-width:600px){#myAccountInsightsPanel{padding:16px;border-radius:16px}.mai-row{display:block}.mai-row span{display:block}.mai-row span:last-child{text-align:left}}
 `;document.head.append(s);
}
function getOverlay(){
 var old=document.getElementById('myAccountInsightsOverlay');if(old)return old;
 style();var ov=el('div');ov.id='myAccountInsightsOverlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','maiTitle');
 var panel=el('div');panel.id='myAccountInsightsPanel';
 var head=el('div','mai-head');var heading=el('div');heading.append(el('div','mai-muted',CFG.toUpperCase()+' · PERSONAL ACCOUNT'));heading.append(el('h2','', 'Hesap Verilerim'));
 var close=el('button','mai-close','Kapat');close.type='button';close.addEventListener('click',()=>ov.classList.remove('open'));head.append(heading,close);panel.append(head);
 var body=el('div');body.id='maiContent';panel.append(body);ov.append(panel);
 ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.remove('open');});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')ov.classList.remove('open');});
 document.body.append(ov);return ov;
}
function metric(label,value){var c=el('div','mai-card');c.append(el('span','',label),el('strong','',String(value)));return c;}
function row(label,value){var r=el('div','mai-row');r.append(el('span','',label),el('span','',value==null||value===''?'—':String(value)));return r;}
function fmt(v){if(!v)return '—';var d=new Date(v);return isNaN(d.getTime())?'—':d.toLocaleString('tr-TR');}
async function open(){
 var ov=getOverlay(),body=document.getElementById('maiContent');ov.classList.add('open');body.replaceChildren(el('p','mai-muted','Hesap verileri güvenli biçimde yükleniyor…'));
 try{
  if(!currentUser())throw new Error('Bu paneli görmek için bu sitedeki hesabına giriş yapmalısın.');
  var results=await Promise.all([cloud(CFG.readFn),cloud(CFG.healthFn),cloud(CFG.linkFn).catch(function(){return {linked:false,checkFailed:true};})]);
  var data=results[0]||{},health=results[1]||{},link=results[2]||{},p=data.profile||{};
  body.replaceChildren();
  var status=el('span','mai-status'+(health.status==='ok'?'':' bad'),health.status==='ok'?'● Site hizmeti yanıt veriyor':'● Site hizmeti kontrol edilemedi');
  body.append(status,el('p','mai-muted','Kontrol: '+fmt(health.checkedAt)+' · Etkinlik geçmişi son 30 günle sınırlıdır.'));
  var grid=el('div','mai-grid');grid.append(metric('Site',CFG.label),metric('Hesap',p.displayName||p.username||'Aktif'),metric('Son 30 gün etkinliği',data.activityCount30d||0),metric('Son etkinlik',fmt(data.lastActivityAt)));body.append(grid);
  var profile=el('section','mai-section');profile.append(el('h3','','Hesap bilgileri'));profile.append(row('Kullanıcı adı',p.username),row('E-posta',p.email),row('Rol / profil',p.role||p.profileType||'Üye'),row('Üyelik başlangıcı',fmt(p.createdAt)),row('EMSYLLIS ID bağlantısı',link.checkFailed?'Kontrol edilemedi':(link.linked?'Bağlı':'Bağlı değil')),row('Bağlantı tarihi',fmt(link.linkedAt)));body.append(profile);
  var activity=el('section','mai-section');activity.append(el('h3','','Site kullanım geçmişi'));
  if(!Array.isArray(data.activities)||!data.activities.length)activity.append(el('div','mai-empty','Henüz etkinlik kaydı yok. Bu panel açıldıktan sonra yeni sayfa ve özellik ziyaretleri kaydedilecek.'));
  else data.activities.forEach(x=>activity.append(row((labels[x.type]||'Etkinlik')+' · '+(x.feature||'Site'),fmt(x.at))));
  body.append(activity);
  body.append(el('p','mai-muted','Gizlilik: Yalnızca sayfa ve özellik kimlikleri ile zaman bilgisi tutulur. Form içerikleri, yazdığın metinler, parolalar ve oturum belirteçleri kaydedilmez. Kayıtları yalnızca kendi hesabın görebilir.'));
 }catch(e){body.replaceChildren(el('div','mai-empty',e&&e.message?e.message:'Hesap verileri yüklenemedi.'));}
}
function launch(){
 if(document.getElementById('myAccountInsightsLauncher'))return;
 var b=el('button','', 'Hesap Verilerim');b.id='myAccountInsightsLauncher';b.type='button';b.addEventListener('click',open);
 var target=null;
 if(CFG.site==='aethrion'){
  var modal=document.getElementById('aethrionAccountProfileModal');
  if(modal){var details=document.getElementById('aeAccountProfileDetails');target=details&&details.parentElement;}
 } else if(CFG.site==='sentrix'){target=document.querySelector('#dashboard .dash-head');}
 else {target=document.querySelector('header')||document.querySelector('nav')||document.querySelector('main');}
 if(target){if(CFG.site==='aethrion')target.append(b);else{b.style.margin='10px 0';target.append(b);}}
}
function record(type,feature){
 if(!currentUser())return;
 cloud(CFG.writeFn,{eventType:type,feature:feature,page:location.pathname}).catch(()=>{});
}
function start(){
 launch();
 if(CFG.site==='aethrion'){
  var original=window.openAccountInfo;
  if(typeof original==='function'&&!original.__maiWrapped){var wrapped=function(){var result=original.apply(this,arguments);setTimeout(launch,0);return result;};wrapped.__maiWrapped=true;window.openAccountInfo=wrapped;}
 }
 var pathFeature=location.pathname.replace(/[^a-zA-Z0-9_./-]/g,'').slice(0,80)||'home';
 record('page_view',pathFeature);
 document.addEventListener('click',function(e){
  var node=e.target&&e.target.closest?e.target.closest('button[id],a[id],[data-feature]'):null;if(!node)return;
  var f=String(node.getAttribute('data-feature')||node.id||'').replace(/[^a-zA-Z0-9_.:-]/g,'').slice(0,64);
  if(!f||f===lastFeature)return;lastFeature=f;record('feature_open',f);
 });
 document.addEventListener('emsyllis:auth-state',function(){launch();});
 if(CFG.site==='aethrion'){
  var moT=0;var mo=new MutationObserver(function(){if(moT)return;moT=setTimeout(function(){moT=0;launch()},400)});mo.observe(document.body,{childList:true,subtree:true});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();