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
 root.innerHTML='<button class="eh-launch" type="button" aria-expanded="false"><span class="eh-mark">E</span><span>EMSYLLIS <small>UYGULAMA MERKEZİ</small></span><span class="eh-chevron">⌄</span></button><section class="eh-panel" hidden><div class="eh-panel-head"><span>EMSYLLIS ECOSYSTEM</span><strong>Uygulama merkezi</strong><p>Projelerin arasında geçiş yap veya bu uygulamadaki hesabını yönet.</p></div><div class="eh-apps">'+apps.map(a=>'<a class="eh-app" href="'+a.url+'"><span class="eh-app-icon">'+a.name.slice(0,1)+'</span><span><b>'+a.name+'</b><small>'+a.desc+'</small></span><i>↗</i></a>').join('')+'</div><button class="eh-account" data-mode="login" type="button">Giriş yap</button><button class="eh-account eh-register" data-mode="signup" type="button">Yeni hesap oluştur</button><a class="eh-manage" href="https://emsyllis.tech/account.html">EMSYLLIS hesap merkezi ve bilgi</a></section>';
 document.body.appendChild(root);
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