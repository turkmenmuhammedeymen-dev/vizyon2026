const fs=require('fs'),path=require('path'),http=require('http');const {chromium}=require('playwright');const R='/home/claude/vizyon2026';
const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(R,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'application/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream');r.end(path.extname(f)=='.html'?fs.readFileSync(f,'utf8').replace(/ integrity="[^"]*"/g,''):fs.readFileSync(f))}).listen(8842,async()=>{
const b=await chromium.launch();const c=await b.newContext({viewport:{width:1300,height:900}});const fake=fs.readFileSync(R+'/tests/browser/fakeparse.js','utf8');
await c.addInitScript(()=>{localStorage.setItem('__fake_login',JSON.stringify({role:'user',plan:'free'}))});
await c.route('**/*',r=>{const u=r.request().url();if(u.includes('parse@6'))return r.fulfill({contentType:'application/javascript',body:fake});if(u.startsWith('http://localhost'))return r.continue();r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let navs=0;p.on('framenavigated',()=>navs++);
await p.goto('http://localhost:8842/index.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(5000);
const st=()=>p.evaluate(()=>({cls:document.body.className,dash:getComputedStyle(document.getElementById('dashboardArea')).display,main:getComputedStyle(document.getElementById('mainSite')).display,splash:!!document.getElementById('splashScreen'),side:!!document.getElementById('aeWorkspaceSidebar'),user:!!(Parse.User.current())}));
console.log('in',await st(),navs);
const n0=navs;
await p.evaluate(()=>{localStorage.removeItem('__fake_login');window.logout()});await p.waitForTimeout(1500);
const o=await st();console.log('out',o,'navs+',navs-n0,errs.slice(0,3));
if(navs!==n0||o.dash!=='none'||o.main==='none'||o.splash||o.side||o.user||errs.length){console.error('Çıkış testi BAŞARISIZ');process.exitCode=1}else console.log('Çıkış (yenilemesiz) duman testi geçti.');
await b.close();s.close()});
