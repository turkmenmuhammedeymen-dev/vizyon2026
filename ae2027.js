/* EMSYLLIS 2027 koyu normalleştirici: açık zeminleri, degradeleri, cam ve parıltıları koyu sisteme çeker; okunmayan metni düzeltir. Dış kaynak yok. */
(function(){
  'use strict';
  var cs0=document.currentScript,D=cs0?cs0.dataset:{};
  var ACC={aethrion:['#1fe0a1','#041a12'],sentrix:['#3aa0ff','#041524'],tdev:['#ff8a3d','#1f0d02'],emsyllis:['#ff3b3b','#07090c']};
  var a=ACC[D.site]||ACC.aethrion,root=document.documentElement;
  root.style.setProperty('--ae-a',a[0]);root.style.setProperty('--ae-on',a[1]);root.setAttribute('data-ae-site',D.site||'aethrion');
  function stored(){try{return localStorage.getItem('aethrion_theme');}catch(e){return null;}}
  var WAS=stored()==='light';
  setInterval(function(){if((stored()==='light')!==WAS){try{location.reload();}catch(e){}}},500);
  if(WAS){var ls=document.querySelectorAll('link[href*="ae2027.css"]');for(var q=0;q<ls.length;q++)ls[q].disabled=true;root.setAttribute('data-ae-off','1');return;}
  var FS=document.createElement('style');FS.id='ae-force';
  FS.textContent='html:root:root:root,html:root:root:root body:not(#_):not(#__):not(#___):not(#____){background-color:#07090c!important;background-image:none!important;color-scheme:dark!important}';
  function force(){var h=document.head||root;if(FS.parentNode!==h||h.lastElementChild!==FS)h.appendChild(FS);}
  force();setInterval(force,2000);
  var SURF=[14,18,24],BG=[7,9,12],TX=[232,236,242],DK=[20,24,31],LN=[34,41,52];
  var SKIP={SCRIPT:1,STYLE:1,LINK:1,META:1,NOSCRIPT:1,SVG:1,IMG:1,VIDEO:1,CANVAS:1,PICTURE:1,IFRAME:1,SOURCE:1,PATH:1,CIRCLE:1,RECT:1,G:1,USE:1};
  function parse(c){var m=/rgba?\(([^)]+)\)/.exec(c);if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);return{r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
  function lum(r,g,b){function f(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}return .2126*f(r)+.7152*f(g)+.0722*f(b);}
  function sat(c){var mx=Math.max(c.r,c.g,c.b),mn=Math.min(c.r,c.g,c.b);return mx===0?0:(mx-mn)/mx;}
  function ratio(l1,l2){var a=Math.max(l1,l2),b=Math.min(l1,l2);return (a+.05)/(b+.05);}
  function set(el,k,v){el.style.setProperty(k,v,'important');}
  function skip(el){if(SKIP[el.tagName.toUpperCase()])return true;if(el.closest&&(el.closest('.cin')||el.closest('[data-ae-keep]')||el.closest('svg')||el.closest('canvas')))return true;return false;}
  function bgOf(el){ // etkin zemin (koyu mu açık mı)
    var e=el;while(e&&e.nodeType===1){var c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>=.5)return c;e=e.parentElement;}return{r:BG[0],g:BG[1],b:BG[2],a:1};}
  function pass(){
    var body=document.body;if(!body)return;
    var els=body.querySelectorAll('*'),i,el,cs,c,l,s,n=els.length;
    [document.documentElement,body].forEach(function(e){var q=getComputedStyle(e),cc=parse(q.backgroundColor);if(q.backgroundImage&&q.backgroundImage!=='none'&&q.backgroundImage.indexOf('url(')===-1)set(e,'background-image','none');if(!cc||cc.a<.5||(lum(cc.r,cc.g,cc.b)>.2)){set(e,'background-color','rgb('+BG+')');}});
    // 1) zeminler, degrade, cam
    for(i=0;i<n;i++){el=els[i];if(skip(el))continue;cs=getComputedStyle(el);
      var bi=cs.backgroundImage;
      if(bi&&bi!=='none'&&bi.indexOf('gradient(')>-1&&bi.indexOf('url(')===-1){set(el,'background-image','none');}
      var bf=cs.backdropFilter||cs.webkitBackdropFilter;
      c=parse(cs.backgroundColor);
      if(c&&c.a>0){
        l=lum(c.r,c.g,c.b);s=sat(c);
        if(c.a>=.5&&l>.6&&s<.35){set(el,'background-color','rgb('+SURF+')');}
        else if(c.a<.5&&l>.6&&s<.35){set(el,'background-color','transparent');}
        else if(bf&&bf!=='none'&&c.a<1){set(el,'background-color','rgb('+SURF+')');}
      }
      var bc=parse(cs.borderTopColor);
      if(bc&&parseFloat(cs.borderTopWidth)>0&&bc.a>0){var bl=lum(bc.r,bc.g,bc.b);if(bl>.55&&sat(bc)<.35)set(el,'border-color','rgb('+LN+')');}
    }
    // 2) metin kontrastı (zemin geçişinden sonra)
    for(i=0;i<n;i++){el=els[i];if(skip(el))continue;
      var own=false,k=el.childNodes;for(var j=0;j<k.length;j++){if(k[j].nodeType===3&&k[j].nodeValue.trim()){own=true;break;}}
      if(!own&&el.tagName!=='INPUT'&&el.tagName!=='BUTTON'&&el.tagName!=='TEXTAREA'&&el.tagName!=='SELECT')continue;
      cs=getComputedStyle(el);c=parse(cs.color);if(!c)continue;
      var bg=bgOf(el),lb=lum(bg.r,bg.g,bg.b),lt=lum(c.r,c.g,c.b);
      if(ratio(lt,lb)<4.5){
        if(lb<.35){set(el,'color','rgb('+TX+')');set(el,'-webkit-text-fill-color','rgb('+TX+')');}
        else{set(el,'color','rgb('+DK+')');set(el,'-webkit-text-fill-color','rgb('+DK+')');}
      }
    }
  }
  var timer=0,busy=false;
  function later(d){clearTimeout(timer);timer=setTimeout(function(){if(busy)return;busy=true;try{pass();}catch(e){if(window.console)console.warn("ae2027",e&&e.message);}busy=false;},d||600);}
  function start(){later(50);setTimeout(function(){later(0);},1500);
    if('MutationObserver' in window){new MutationObserver(function(m){for(var i=0;i<m.length;i++){var t=m[i].target;if(t&&t.closest&&t.closest('.cin'))continue;later(700);return;}}).observe(document.body,{childList:true,subtree:true});}
    addEventListener('load',function(){later(200);});
    var runs=0,iv=setInterval(function(){later(0);if(++runs>=10)clearInterval(iv);},3000);
    if('MutationObserver' in window){var mo=new MutationObserver(function(){later(300);});mo.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});mo.observe(document.body,{attributes:true,attributeFilter:['class','data-theme']});}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
