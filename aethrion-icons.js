/* AETHRION satır simgeleri: boş simge kutularını (feature/category/model-mini) satır-çizgi SVG ile doldurur. Dış kaynak yok. */
(function(){
  'use strict';
  var P={
    chat:'M4 5h16v11H9l-5 4z',
    code:'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
    search:'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
    cube:'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    users:'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20v-1a5 5 0 0110 0v1M17 11a2.5 2.5 0 100-5M16 14.2A5 5 0 0121 19v1',
    trophy:'M8 4h8v5a4 4 0 01-8 0zM8 6H4v2a3 3 0 003 3M16 6h4v2a3 3 0 01-3 3M12 13v4M8 21h8M10 17h4',
    book:'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',
    wallet:'M3 7a2 2 0 012-2h13v3M3 7v11a2 2 0 002 2h15V8H5a2 2 0 01-2-1zM16 14h2',
    lock:'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3M12 15v2',
    login:'M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M14 8l4 4-4 4M18 12H9',
    shieldheart:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 15s-3-1.8-3-4a1.7 1.7 0 013-.8 1.7 1.7 0 013 .8c0 2.2-3 4-3 4z',
    bell:'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
    shieldcheck:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
    bolt:'M13 3L5 13h6l-1 8 8-10h-6z',
    lang:'M3 12a9 9 0 1018 0 9 9 0 00-18 0zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    flame:'M12 3s5 4 5 9a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z',
    rocket:'M5 19l3-1 8-8a6 6 0 003-7 6 6 0 00-7 3l-8 8zM9 15l-3 3M14 10h.01M5 14l-2 1 2 2M10 19l-1 2-2-2',
    swords:'M4 4l9 9M4 4v4l1 1h3M20 4l-9 9M20 4v4l-1 1h-3M7 17l-3 3M17 17l3 3M13 13l-2 2',
    terminal:'M4 5h16v14H4zM8 10l3 2-3 2M13 15h4',
    puzzle:'M9 4a2 2 0 014 0v2h4v4h-2a2 2 0 000 4h2v4h-4v-2a2 2 0 00-4 0v2H5v-4h2a2 2 0 000-4H5V6h4z',
    phone:'M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2',
    monitor:'M3 5h18v11H3zM9 20h6M12 16v4',
    briefcase:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
    image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
    gift:'M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8c-2 0-4-1-4-3a2 2 0 013-1c1 .8 1 2 1 4zM12 8c2 0 4-1 4-3a2 2 0 00-3-1c-1 .8-1 2-1 4z',
    poll:'M5 20V10M12 20V4M19 20v-7M3 20h18',
    brain:'M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3V4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3V4z',
    grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    cpu:'M7 7h10v10H7zM10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3',
    heart:'M12 20s-8-5-8-10a4.5 4.5 0 018-2.7A4.5 4.5 0 0120 10c0 5-8 10-8 10z',
    star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    palette:'M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a4 4 0 004-4c0-5-4.5-10-9-10zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01M17 11h.01',
    cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5',
    sparkle:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    coins:'M12 4c4 0 7 1 7 2.5S16 9 12 9 5 8 5 6.5 8 4 12 4zM5 6.5v4C5 12 8 13 12 13s7-1 7-2.5v-4M5 10.5v4C5 16 8 17 12 17s7-1 7-2.5v-4',
    power:'M12 3v9M6.3 6.3a8 8 0 1011.4 0',
    mic:'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3',
    eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
    activity:'M3 12h4l3-8 4 16 3-8h4',
    plug:'M9 3v5M15 3v5M6 8h12v4a6 6 0 01-12 0zM12 18v3',
    globe:'M3 12a9 9 0 1018 0 9 9 0 00-18 0zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'
  };
  var RULES=[
    [/pilot/,'rocket'],
    [/tek tuş|pc.?yi aç|uyandır|güç komut/,'power'],[/köprü|priz/,'plug'],[/sesli ajan|ekran görme|mikrofon/,'eye'],[/canlı işlem|akış/,'activity'],[/hızlı mod|onay sistemi/,'shieldcheck'],[/çevrimdışı|ollama/,'cpu'],[/her işletim|windows|macos|linux/,'monitor'],
    [/koç|coach|asistan|sohbet|chat|dm\b/,'chat'],[/kod|code|editör/,'code'],[/arama|search/,'search'],[/3d|stüdyo|studio/,'cube'],
    [/community|topluluk|takım|ekip|ortak|team/,'users'],[/yarış|liderlik|ödül|competition/,'trophy'],[/academy|akademi|kütüphane|eğitim|ders|öğren|education/,'book'],
    [/puan mağaza|cüzdan|wallet|kazan|earn/,'wallet'],[/aes|şifre|güvenlik|security|gizlilik/,'lock'],[/giriş|google|facebook|login/,'login'],
    [/ebeveyn|parent/,'shieldheart'],[/duyuru|anket|rozet/,'bell'],[/iki adım|doğrulama|oturum|2fa/,'shieldcheck'],[/kısayol|rütbe|hızlı/,'bolt'],
    [/dil|language|çeviri/,'lang'],[/seri|streak/,'flame'],[/uzay|space/,'rocket'],[/savaş|battle|çoklu ai/,'swords'],[/jarvis|komuta|terminal/,'terminal'],
    [/eklenti|plugin|uzantı/,'puzzle'],[/telefon|qr|mobil|kumanda/,'phone'],[/masaüstü|desktop|ajan/,'monitor'],[/workforce|iş gücü|profesyonel|professional/,'briefcase'],
    [/görsel|resim|image|yaratıcı|creative/,'image'],[/davet|sürpriz|surprise|hediye/,'gift'],[/proje talep|poll/,'poll'],[/zeka|quiz|test/,'brain'],[/katalog|model/,'grid'],
    [/sağlık|health/,'heart'],[/oyun|gamif/,'star'],[/sosyal|social/,'users']
  ];
  var CAT={assistant:'chat',education:'cap',gamification:'star',creative:'palette',professional:'briefcase',health:'heart',social:'users',surprise:'sparkle',earn:'coins'};
  function title(e){var c=e.closest('.feature-card,.category-card,.model-mini-card')||e.parentElement;if(!c)return'';var t=c.querySelector('.feature-title,.category-title,.model-mini-name,h2,h3,h4,strong,b');return((t||c).textContent||'').trim().toLowerCase().slice(0,80);}
  function pick(e){
    var c=e.closest('.category-card');if(c){for(var k in CAT)if(c.classList.contains('cat-'+k))return CAT[k];}
    if(e.classList.contains('model-mini-icon'))return 'cpu';
    var t=title(e);for(var i=0;i<RULES.length;i++)if(RULES[i][0].test(t))return RULES[i][1];
    return 'sparkle';
  }
  function fill(root){
    var els=(root||document).querySelectorAll('.feature-icon,.category-icon,.model-mini-icon');
    for(var i=0;i<els.length;i++){var e=els[i];
      if(e.getAttribute('data-ae-ic')||e.textContent.trim()||e.querySelector('svg,img'))continue;
      var cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/gradient/.test(cs.backgroundImage))continue;
      var n=pick(e);
      e.setAttribute('data-ae-ic',n);e.setAttribute('aria-hidden','true');
      e.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="display:block;width:26px;height:26px;color:var(--ae-ic,inherit)"><path d="'+P[n]+'"/></svg>';
    }
  }
  function go(){try{fill();}catch(e){}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
  window.addEventListener('load',function(){go();setTimeout(go,1200);});
  if('MutationObserver' in window){var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(go,300);}).observe(document.documentElement,{childList:true,subtree:true});}
})();
