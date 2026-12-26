/* Sinematik sahne bölümü. Dış kaynak yok; 3B nesne Canvas 2D ile çizilir. Kullanım: <script src="cinema.js" data-hero=".hero" data-accent="#1fe0a1" data-on="#041a12" data-shape="core" data-brand="AETHRION" defer>
   Sahne metinleri window.CINEMA_SCENES içinden gelir (cinema-<site>.json değil, doğrudan sayfanın kendi betiğinden). */
(function(){
  'use strict';
  var cs=document.currentScript; if(!cs) return;
  var D=cs.dataset, scenes=window.CINEMA_SCENES; if(!scenes||!scenes.length) return;
  function boot(){
    if(document.querySelector('.cin')) return;
    var hero=document.querySelector(D.hero||'.hero'); if(!hero) return;
    var root=document.createElement('section'); root.className='cin'; root.setAttribute('aria-label',D.brand+' sahneleri');
    root.style.setProperty('--cin-a',D.accent||'#1fe0a1'); root.style.setProperty('--cin-on',D.on||'#041a12');
    var h='<div class="cin-stick"><canvas class="cin-cv" aria-hidden="true"></canvas><div class="cin-grain" aria-hidden="true"></div>';
    h+='<div class="cin-top"><span>'+esc(D.brand)+' <b>//</b> '+(D.brand==='EMSYLLIS'?'GRUP':'EMSYLLIS')+'</span><nav class="cin-pills" aria-label="Sahneler">';
    scenes.forEach(function(s,i){h+='<button type="button" class="cin-pill" data-i="'+i+'">0'+(i+1)+' '+esc(s.tag)+'</button>';});
    h+='</nav></div>';
    scenes.forEach(function(s,i){
      h+='<div class="cin-scene'+(i%2?' r':'')+'" data-i="'+i+'"><h2>'+s.title+'</h2><p>'+esc(s.text)+'</p>';
      if(s.href) h+='<a class="cin-btn" href="'+esc(s.href)+'">'+esc(s.cta||'Devam')+'</a>';
      if(s.note) h+='<div class="cin-note">'+esc(s.note)+'</div>';
      h+='</div>';
    });
    h+='<div class="cin-count" aria-hidden="true"><span class="cin-n">01</span><small>/ 0'+scenes.length+'</small></div>';
    h+='<div class="cin-hint" aria-hidden="true">Keşfetmek için kaydır</div><div class="cin-prog" aria-hidden="true"><i></i></div></div>';
    root.innerHTML=h;
    hero.parentNode.insertBefore(root,hero.nextSibling);
    harden(root,D.accent||'#1fe0a1');
    run(root);
  }

  function harden(root,acc){
    function sp(el,o){for(var k in o)el.style.setProperty(k,o[k],'important');}
    [].forEach.call(root.querySelectorAll('.cin-scene h2'),function(h){
      sp(h,{'color':'#e8ecf2','-webkit-text-fill-color':'#e8ecf2','background':'none','background-image':'none','-webkit-background-clip':'border-box','background-clip':'border-box','opacity':'1','filter':'none','animation':'none','text-shadow':'none','font-family':'Anton,Impact,"Arial Narrow Bold",Haettenschweiler,sans-serif','font-weight':'400','text-transform':'uppercase'});
      [].forEach.call(h.querySelectorAll('em'),function(e){sp(e,{'color':acc,'-webkit-text-fill-color':acc,'background':'none','background-image':'none','-webkit-background-clip':'border-box','background-clip':'border-box','opacity':'1'});});
    });
    [].forEach.call(root.querySelectorAll('.cin-n'),function(e){sp(e,{'color':acc,'-webkit-text-fill-color':acc,'background':'none'});});
    [].forEach.call(root.querySelectorAll('.cin-scene p'),function(e){sp(e,{'color':'#b4bdc9','-webkit-text-fill-color':'#b4bdc9','opacity':'1','background':'none'});});
    [].forEach.call(root.querySelectorAll('.cin-pills,.cin-top'),function(e){sp(e,{'background':'none','background-color':'transparent','box-shadow':'none','border':'0','backdrop-filter':'none','-webkit-backdrop-filter':'none'});});
    [].forEach.call(root.querySelectorAll('.cin-pills'),function(e){sp(e,{'width':'auto','max-width':'none','margin':'0 0 0 auto','padding':'0','position':'static','justify-content':'flex-end','gap':'8px','flex-direction':'row','transform':'none'});});
    [].forEach.call(root.querySelectorAll('canvas.cin-cv'),function(e){sp(e,{'display':'block','opacity':'1','visibility':'visible','filter':'none','mix-blend-mode':'normal','position':'absolute','width':'100%','height':'100%','left':'0','top':'0'});});
    [].forEach.call(root.querySelectorAll('.cin-pill'),function(e){sp(e,{'background-image':'none','box-shadow':'none','text-shadow':'none'});});
  }
  function esc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  // --- 3B geometri ---
  function shape(kind){
    var P=[],E=[],i,j;
    function box(cx,cy,cz,w,h,d){var b=P.length,s=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
      s.forEach(function(v){P.push([cx+v[0]*w,cy+v[1]*h,cz+v[2]*d]);});
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function(e){E.push([b+e[0],b+e[1]]);});}
    if(kind==='core'){ // ikosahedron + yörünge düğümleri
      var t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
      v.forEach(function(p){P.push([p[0]*.9,p[1]*.9,p[2]*.9]);});
      for(i=0;i<12;i++)for(j=i+1;j<12;j++){var dx=v[i][0]-v[j][0],dy=v[i][1]-v[j][1],dz=v[i][2]-v[j][2];if(Math.abs(dx*dx+dy*dy+dz*dz-4)<.01)E.push([i,j]);}
      for(i=0;i<14;i++){var a=i/14*Math.PI*2,r=2.6+(i%3)*.5;P.push([Math.cos(a)*r,Math.sin(a*2)*.8,Math.sin(a)*r]);}
    }else if(kind==='monolith'){ box(0,0,0,.9,2.2,.5);
      var rb=P.length;for(i=0;i<48;i++){var a2=i/48*Math.PI*2;P.push([Math.cos(a2)*2.5,-1.6,Math.sin(a2)*2.5]);}
      for(i=0;i<48;i++)E.push([rb+i,rb+((i+1)%48)]);
    }else if(kind==='stairs'){ for(i=0;i<6;i++)box(-2.2+i*.9,1.4-i*.55,0,.42,.07,.9);
    }else{ box(-1.5,-.4,0,.7,1.3,.7);box(-.5,.2,0,.7,1.9,.7);box(.5,-.2,0,.7,1.5,.7);box(1.5,.5,0,.7,2.3,.7);}
    return {P:P,E:E};
  }
  function run(root){
    var cv=root.querySelector('.cin-cv'),ctx=cv.getContext('2d'),G=shape(D.shape||'core'),
        sc=[].slice.call(root.querySelectorAll('.cin-scene')),stick=root.querySelector('.cin-stick'),pills=[].slice.call(root.querySelectorAll('.cin-pill')),
        nEl=root.querySelector('.cin-n'),bar=root.querySelector('.cin-prog i'),
        reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,
        W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,2),prog=0,cur=-1,acc=D.accent||'#1fe0a1',raf=0,vis=true,t0=performance.now();
    function size(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    function setScene(i){if(i===cur)return;cur=i;sc.forEach(function(s,k){s.classList.toggle('on',k===i);});pills.forEach(function(p,k){p.classList.toggle('on',k===i);});nEl.textContent='0'+(i+1);}
    function scroll(){var r=root.getBoundingClientRect(),total=root.offsetHeight-innerHeight;stick.classList.toggle('fx',r.top<=0&&r.bottom>=innerHeight);stick.classList.toggle('end',r.bottom<innerHeight);prog=total>0?Math.min(1,Math.max(0,-r.top/total)):0;
      setScene(Math.min(sc.length-1,Math.floor(prog*sc.length)));bar.style.transform='scaleY('+prog+')';}
    function draw(now){
      ctx.clearRect(0,0,W,H);
      var gx=ctx.createRadialGradient(W*.5,H*.55,10,W*.5,H*.55,Math.max(W,H)*.6);gx.addColorStop(0,'rgba(255,255,255,0.04)');gx.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=gx;ctx.fillRect(0,0,W,H);
      var ang=(reduce?.6:(now-t0)/9000)+prog*Math.PI*2.4,tilt=.35+Math.sin(prog*Math.PI)*.5,ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(tilt),st=Math.sin(tilt),
          cam=7,f=Math.min(W,H)*.9/ (cam), cx=W*(scenes_side()),cy=H*.5,pr=[];
      function scenes_side(){return W<720?.5:(cur%2?.3:.7);}
      G.P.forEach(function(p){var x=p[0]*ca+p[2]*sa,z=-p[0]*sa+p[2]*ca,y=p[1]*ct-z*st;z=p[1]*st+z*ct;var k=f*cam/(cam+z+1.2);pr.push([cx+x*k*.55,cy+y*k*.55,z,k]);});
      ctx.lineWidth=1.2;ctx.strokeStyle=acc;
      G.E.forEach(function(e){var a=pr[e[0]],b=pr[e[1]];ctx.globalAlpha=Math.max(.12,Math.min(.85,.5-(a[2]+b[2])*.09));ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();});
      ctx.fillStyle=acc;
      for(var i=0;i<pr.length;i++){var q=pr[i];ctx.globalAlpha=Math.max(.2,Math.min(1,.7-q[2]*.1));ctx.beginPath();ctx.arc(q[0],q[1],Math.max(1.4,q[3]*.012),0,6.283);ctx.fill();}
      ctx.globalAlpha=1;
    }
    function loop(now){if(vis)draw(now);raf=requestAnimationFrame(loop);}
    size();scroll();setScene(Math.max(0,cur<0?0:cur));draw(performance.now());
    addEventListener('resize',function(){size();scroll();draw(performance.now());},{passive:true});
    addEventListener('scroll',function(){scroll();if(reduce)draw(performance.now());},{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(en){vis=en[0].isIntersecting;},{threshold:0}).observe(root);
    pills.forEach(function(p){p.addEventListener('click',function(){var i=+p.dataset.i,total=root.offsetHeight-innerHeight,top=root.getBoundingClientRect().top+scrollY;scrollTo({top:top+total*(i+.5)/sc.length,behavior:reduce?'auto':'smooth'});});});
    if(!reduce)raf=requestAnimationFrame(loop);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
