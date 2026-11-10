(function(){
'use strict';
const apps=[{id:'aethrion',name:'AETHRION',url:'https://www.aethrion.dev/',desc:'AI & Productivity'},{id:'sentrix',name:'SENTRIX',url:'https://sentrix-security.vercel.app/',desc:'Digital Trust'},{id:'tdevkuantum',name:'TdevKuantum',url:'https://tdevkuantum.vercel.app/',desc:'Education & Academy'}];
function openAuth(mode){
 const host=location.hostname;
 if(host.includes('aethrion.dev')){
  if(typeof window.authModal==='function'){window.authModal(true);if(typeof window.switchTab==='function')window.switchTab(mode);return;}
  const b=document.querySelector('[data-open-auth="'+mode+'"]');if(b){b.click();return;}
 }
 if(host.includes('sentrix')){const b=document.querySelector('[data-open-auth="'+mode+'"]');if(b){b.click();return;}const m=document.getElementById('authModal');if(m)m.classList.remove('hidden');}
 if(host.includes('tdevkuantum')){
  const selectors=mode==='signup'?['#btn-register','[data-auth="signup"]','[onclick*="register" i]','[onclick*="signup" i]']:['#btn-login','[data-auth="login"]','[onclick*="login" i]'];
  for(const s of selectors){const b=document.querySelector(s);if(b){b.click();return;}}
 }
 location.href='https://emsyllis.tech/account.html?app='+encodeURIComponent(host);
}
function mount(){
 if(document.getElementById('emsyllis-hub-launcher'))return;
 const root=document.createElement('div');root.id='emsyllis-hub-launcher';
 root.innerHTML='<button class="eh-launch" type="button" aria-expanded="false"><span class="eh-mark">E</span><span>EMSYLLIS <small>UYGULAMA MERKEZİ</small></span><span class="eh-chevron">⌄</span></button><section class="eh-panel" hidden><div class="eh-panel-head"><span>EMSYLLIS ECOSYSTEM</span><strong>Uygulama merkezi</strong><p>Projelerin arasında geçiş yap veya bu uygulamadaki hesabını yönet.</p></div><div class="eh-apps">'+apps.map(a=>'<a class="eh-app" href="'+a.url+'"><span class="eh-app-icon">'+a.name.slice(0,1)+'</span><span><b>'+a.name+'</b><small>'+a.desc+'</small></span><i>↗</i></a>').join('')+'</div><a class="eh-github" href="https://github.com/EMSYLLIS" target="_blank" rel="noopener noreferrer" aria-label="EMSYLLIS GitHub organizasyonunu görüntüle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.62 1.22 3.26.93.1-.73.39-1.22.71-1.5-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.64 5.27-5.15 5.55.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z"/></svg><span>EMSYLLIS organizasyonunu görüntüle<small>GITHUB ORGANIZATION · EMSYLLIS</small></span><b>↗</b></a><button class="eh-account" data-mode="login" type="button">Giriş yap</button><button class="eh-account eh-register" data-mode="signup" type="button">Yeni hesap oluştur</button><a class="eh-manage" href="https://emsyllis.tech/account.html">EMSYLLIS hesap merkezi ve bilgi</a></section>';
 document.body.appendChild(root);
 const orgDirect=document.createElement('a');orgDirect.className='eh-org-direct';orgDirect.href='https://github.com/EMSYLLIS';orgDirect.target='_blank';orgDirect.rel='noopener noreferrer';orgDirect.setAttribute('aria-label','EMSYLLIS GitHub organizasyonunu görüntüle');orgDirect.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.62 1.22 3.26.93.1-.73.39-1.22.71-1.5-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.08-1.15 3.08-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.64 5.27-5.15 5.55.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z"/></svg><span>Organizasyonu görüntüle</span><b>↗</b>';document.body.appendChild(orgDirect);
 const btn=root.querySelector('.eh-launch'),panel=root.querySelector('.eh-panel');
 const authLine=root.querySelector('#eh-auth-state');
 const appId=location.hostname.includes('aethrion.dev')?'aethrion':location.hostname.includes('sentrix')?'sentrix':'tdevkuantum';
 function paintAuth(detail){if(!authLine)return;const d=detail||{};authLine.textContent=d.authenticated?'Bu uygulamada oturum açık'+(d.displayName?' · '+d.displayName:''):'Bu uygulamada oturum kapalı';authLine.dataset.authenticated=d.authenticated?'true':'false';}
 window.addEventListener('emsyllis:auth-state',e=>{if(e.detail&&e.detail.app===appId)paintAuth(e.detail);});
 window.addEventListener('aethrion:authenticated',e=>{if(appId==='aethrion')paintAuth({authenticated:true,displayName:e.detail&&e.detail.user&&(e.detail.user.get('name')||e.detail.user.get('email'))});});
 try{if(window.Parse&&Parse.User){Promise.resolve(typeof Parse.User.currentAsync==='function'?Parse.User.currentAsync():Parse.User.current()).then(user=>paintAuth({authenticated:!!(user&&user.getSessionToken()),displayName:user&&(user.get('name')||user.get('username')||user.get('email'))})).catch(()=>paintAuth({authenticated:false}));}else paintAuth({authenticated:false});}catch(_){paintAuth({authenticated:false});}
 btn.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;btn.setAttribute('aria-expanded',String(open));});
 root.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>openAuth(b.dataset.mode)));
 document.addEventListener('click',e=>{if(!root.contains(e.target)){panel.hidden=true;btn.setAttribute('aria-expanded','false');}});
 const requested=new URLSearchParams(location.search).get('emsyllisAuth');
 if(requested==='login'||requested==='signup')setTimeout(()=>openAuth(requested),450);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();