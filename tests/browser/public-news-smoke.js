const fs=require('fs'),path=require('path'),http=require('http');const {chromium}=require('playwright');const R=path.join(__dirname,'..','..');
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(R,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const t={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/octet-stream';r.writeHead(200,{'content-type':t});r.end(f.endsWith('.html')?fs.readFileSync(f,'utf8').replace(/ integrity="[^"]*"/g,''):fs.readFileSync(f))}).listen(8843,async()=>{
const b=await chromium.launch();const fake=fs.readFileSync(R+'/tests/browser/fakeparse.js','utf8');let bad=0;const ok=(c,m)=>{console.log((c?'ok ':'FAIL ')+m);if(!c)bad=1};
for(const loggedIn of [false,true]){const c=await b.newContext({viewport:{width:1300,height:900}});
 if(loggedIn)await c.addInitScript(()=>localStorage.setItem('__fake_login',JSON.stringify({role:'user',plan:'free'})));
 await c.route('**/*',r=>{const u=r.request().url();if(u.includes('parse@6'))return r.fulfill({contentType:'application/javascript',body:fake});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8843/index.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
 const info=await p.evaluate(()=>({ann:document.getElementById('announcementList').innerText,polls:document.querySelectorAll('#pollContainer .poll-question').length,opts:document.querySelectorAll('#pollContainer .poll-option[role=button]').length,cta:[...document.querySelectorAll('#pollContainer button')].map(x=>x.textContent)}));
 const vis=await p.evaluate(()=>{const r=document.getElementById('pollContainer').getBoundingClientRect();let e=document.getElementById('pollContainer'),h=false;while(e){if(getComputedStyle(e).display==='none')h=true;e=e.parentElement}return {h,w:r.width,news:!!document.getElementById('aewNews'),newsPolls:document.querySelectorAll('#aewNews .aewn-poll').length}});ok(!vis.h&&vis.w>0,(loggedIn?'girişli':'girişsiz')+': anket bölümü ekranda görünür');if(loggedIn)console.log('  hoş geldin paneli:',JSON.stringify(vis));
 const tag=loggedIn?'girişli':'girişsiz';
 ok(/Bakım duyurusu/.test(info.ann),tag+': duyuru görünür');ok(info.polls===2,tag+': 2 aktif anket ('+info.polls+')');
 if(loggedIn)ok(info.opts>0,tag+': oy verilebilir seçenekler var');else{ok(info.opts===0,tag+': oy butonu yok');ok(info.cta.length===2&&/giriş/i.test(info.cta[0]),tag+': giriş CTA');}
 ok(errs.length===0,tag+': sayfa hatası yok '+errs.slice(0,2));await c.close()}
await b.close();s.close();process.exit(bad)});
