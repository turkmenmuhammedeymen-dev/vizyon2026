(function(){
'use strict';
const apps=[
 {id:'aethrion',name:'AETHRION',url:'https://www.aethrion.dev/',desc:'AI & Productivity'},
 {id:'sentrix',name:'SENTRIX',url:'https://sentrix-security.vercel.app/',desc:'Digital Trust'},
 {id:'tdevkuantum',name:'TdevKuantum',url:'https://tdevkuantum.vercel.app/',desc:'Education & Academy'}
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function authAction(){
 const host=location.hostname;
 if(host.includes('aethrion.dev')){
  if(typeof window.authModal==='function'){window.authModal(true);if(typeof window.switchTab==='function')window.switchTab('login');return;}
  const b=document.querySelector('[data-open-auth="login"]');if(b){b.click();return;}
 }
 if(host.includes('sentrix')){
  const b=document.querySelector('[data-open-auth="login"]');if(b){b.click();return;}
  const m=document.getElementById('authModal');if(m)m.classList.remove('hidden');
 }
 if(host.includes('tdevkuantum')){
  const b=document.querySelector('#btn-login,[data-auth="login"],[onclick*="login"],[onclick*="Login"]');if(b){b.click();return;}
 }
 location.href='https://emsyllis.tech/account.html?app='+encodeURIComponent(host);
}
function mount(){
 if(document.getElementById('emsyllis-hub-launcher'))return;
 const root=document.createElement('div');root.id='emsyllis-hub-launcher';
 root.innerHTML='<button class="eh-launch" type="button" aria-expanded="false"><span class="eh-mark">E</span><span>EMSYLLIS <small>UYGULAMA MERKEZİ</small></span><span class="eh-chevron">⌄</span></button><section class="eh-panel" hidden><div class="eh-panel-head"><span>EMSYLLIS ECOSYSTEM</span><strong>Uygulama merkezi</strong><p>Diğer projelerine geç veya bu uygulamadaki hesabını aç.</p></div><div class="eh-apps">'+apps.map(a=>'<a class="eh-app" href="'+a.url+'"><span class="eh-app-icon">'+a.name.slice(0,1)+'</span><span><b>'+a.name+'</b><small>'+a.desc+'</small></span><i>↗</i></a>').join('')+'</div><button class="eh-account" type="button">Bu uygulamada giriş / kayıt</button><a class="eh-manage" href="https://emsyllis.tech/account.html">Hesap ve gizlilik hakkında bilgi</a></section>';
 document.body.appendChild(root);
 const btn=root.querySelector('.eh-launch'),panel=root.querySelector('.eh-panel');
 btn.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;btn.setAttribute('aria-expanded',String(open));});
 root.querySelector('.eh-account').addEventListener('click',authAction);
 document.addEventListener('click',e=>{if(!root.contains(e.target)){panel.hidden=true;btn.setAttribute('aria-expanded','false');}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();