const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root='/home/claude/vizyon2026';
(async()=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(root,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}const e=path.extname(f);r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[e]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);const port=s.address().port;
const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});await c.addInitScript(()=>{try{localStorage.setItem('aethrion_cookie_consent','1')}catch(e){}});
await c.route('**/*',r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());
const p=await c.newPage();await p.goto('http://localhost:'+port+'/index.html#jarvis',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);
await p.waitForFunction(()=>window.__aethrionPanels&&window.__aethrionPanels.builtin&&window.__aethrionPanels.builtin['AETHRION Masaüstü'],null,{timeout:30000});const ok=await p.evaluate(()=>window.__aethrionPanels.builtin['AETHRION Masaüstü']('AETHRION Masaüstü'));
await p.waitForTimeout(1500);
const btn=p.locator('text=Telefon uygulamasını indir');const nb=await btn.count();let mo=0,qr=0;
if(await btn.count()){await p.evaluate(()=>document.querySelector('[data-a=phone]').click());await p.waitForTimeout(500);mo=await p.locator('#aeKmModal').count();qr=await p.locator('#aeKmModal svg').count();}
await b.close();s.close();const good=nb===1&&mo===1&&qr>=1;console.log((good?'ok':'FAIL')+' masaüstü panelinde telefon indirme düğmesi + QR penceresi');process.exit(good?0:1)})();
