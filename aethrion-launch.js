/* AETHRION · GEÇİCİ TANITIM BANDI («11 modelli yapay zekâ»)
 * KALDIRMAK İÇİN: index.html içindeki  <script defer src="./aethrion-launch.js...">  satırını sil (bu dosya da silinebilir).
 * Başka hiçbir dosyada bağlantısı yoktur. İstersen otomatik bitiş: aşağıdaki EXPIRES tarihini doldur (YYYY-MM-DD), o günden sonra kendiliğinden görünmez. */
(function (w) {
  'use strict';
  var EXPIRES = ''; // örn. '2026-12-31'  (boşsa süresiz)
  var d = w.document;
  if (w.__aeLaunchBanner) return; w.__aeLaunchBanner = true;
  if (EXPIRES && new Date() > new Date(EXPIRES + 'T23:59:59')) return;

  var CSS = '' +
  '#aeLaunch,#aeLaunch *{box-sizing:border-box}#aeLaunch{position:relative;overflow:hidden;margin:0;padding:72px 20px 80px;color:#fff;isolation:isolate;' +
    'background:radial-gradient(1200px 500px at 15% 0%,rgba(139,107,255,.55),transparent 60%),radial-gradient(900px 500px at 90% 20%,rgba(0,200,255,.35),transparent 60%),radial-gradient(900px 500px at 50% 110%,rgba(255,80,160,.35),transparent 60%),#070914}' +
  '#aeLaunch::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,#ffd76a,#ff6ac1,#7a6bff,#27d8ff,#46f0a0,#ffd76a);opacity:.16;filter:blur(70px);animation:aeLSpin 22s linear infinite}' +
  '#aeLaunch .aeL-in{max-width:1180px;margin:0 auto;text-align:center;position:relative;z-index:2}' +
  '#aeLaunch .aeL-tag{display:inline-flex;gap:8px;align-items:center;padding:7px 16px;border-radius:999px;font:700 12px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#ffe9a8!important;border:1px solid rgba(255,215,106,.55);background:rgba(255,215,106,.1);box-shadow:0 0 24px rgba(255,215,106,.25)}' +
  '#aeLaunch h2{margin:22px 0 10px;font:800 clamp(34px,6.4vw,76px)/1.04 Georgia,"Times New Roman",serif;letter-spacing:.01em;border:0;padding:0}' +
  '#aeLaunch .aeL-gold{background:linear-gradient(100deg,#e0a21a 0%,#ffd76a 22%,#fff6c9 38%,#ffcf4a 52%,#e0a21a 70%,#ffd76a 88%,#e0a21a 100%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;animation:aeLShine 5s linear infinite;filter:drop-shadow(0 0 18px rgba(255,200,70,.45))}' +
  '#aeLaunch .aeL-num{font-size:1.25em}' +
  '#aeLaunch .aeL-sub{max-width:760px;margin:0 auto 38px;font:500 clamp(15px,2vw,19px)/1.6 system-ui,sans-serif;color:#e6e8ff!important}' +
  '#aeLaunch .aeL-pills{list-style:none;margin:-14px auto 34px;padding:0;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#aeLaunch .aeL-pills li{margin:0;padding:8px 16px;border-radius:999px;font:700 13px/1 system-ui,sans-serif;color:#fff!important;background:linear-gradient(135deg,rgba(255,215,106,.25),rgba(122,107,255,.25));border:1px solid rgba(255,215,106,.6);box-shadow:0 0 18px rgba(255,215,106,.2)}' +
  '#aeLaunch .aeL-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;text-align:left}' +
  '#aeLaunch .aeL-card{position:relative;padding:22px 20px 20px;border-radius:20px;background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:transform .35s,box-shadow .35s,border-color .35s}' +
  '#aeLaunch .aeL-card:hover{transform:translateY(-6px);border-color:rgba(255,215,106,.8);box-shadow:0 18px 44px rgba(122,107,255,.35),0 0 30px rgba(255,215,106,.25)}' +
  '#aeLaunch .aeL-ic{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:23px;margin-bottom:14px;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 8px 22px var(--c2)}' +
  '#aeLaunch .aeL-card h3{margin:0 0 6px;font:800 18px/1.25 system-ui,sans-serif;color:#fff!important;border:0;padding:0;text-shadow:0 2px 10px rgba(0,0,0,.35)}' +
  '#aeLaunch .aeL-card p{margin:0;font:500 13.5px/1.55 system-ui,sans-serif;color:#dfe2ff!important}' +
  '#aeLaunch .aeL-cta{margin-top:40px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap}' +
  '#aeLaunch .aeL-btn{cursor:pointer;border:0;border-radius:14px;padding:15px 28px;font:800 15px/1 system-ui,sans-serif;color:#2a1a00!important;background:linear-gradient(100deg,#ffcf4a,#fff1b0,#ffcf4a);background-size:220% 100%;animation:aeLShine 4s linear infinite;box-shadow:0 10px 30px rgba(255,200,70,.4)}' +
  '#aeLaunch .aeL-btn.alt{color:#fff!important;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.35);box-shadow:none;animation:none}' +
  '#aeLaunch .aeL-btn:focus-visible{outline:3px solid #fff;outline-offset:3px}' +
  '#aeLaunch .aeL-star{position:absolute;z-index:1;width:var(--s);height:var(--s);left:var(--x);top:var(--y);background:radial-gradient(circle,#fff 0,#ffe9a8 35%,transparent 70%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);animation:aeLTw var(--t) ease-in-out var(--d) infinite;pointer-events:none}' +
  'html body #aeLaunch .aeL-card{background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.04))!important;border-color:rgba(255,255,255,.22)!important}html body #aeLaunch .aeL-card:hover{border-color:rgba(255,215,106,.8)!important}' +
  '@keyframes aeLShine{to{background-position:-260% 0}}@keyframes aeLSpin{to{transform:rotate(360deg)}}' +
  '@keyframes aeLTw{0%,100%{opacity:.1;transform:scale(.4) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}' +
  '@media(prefers-reduced-motion:reduce){#aeLaunch::before,#aeLaunch .aeL-gold,#aeLaunch .aeL-btn,#aeLaunch .aeL-star{animation:none!important}#aeLaunch .aeL-card{transition:none}}' +
  '@media(max-width:560px){#aeLaunch{padding:52px 16px 60px}#aeLaunch .aeL-grid{grid-template-columns:1fr 1fr}}@media(max-width:380px){#aeLaunch .aeL-grid{grid-template-columns:1fr}}';

  var ITEMS = [
    ['💻', 'Kodlama', 'Kod yaz, hata ayıkla, projeni baştan sona geliştir.', '#00c6ff', '#4f6bff'],
    ['📊', 'Analiz', 'Veriyi, belgeyi ve metni derinlemesine analiz et.', '#46f0a0', '#12b886'],
    ['💬', 'Gelişmiş Sohbet', 'Bağlamı koruyan, doğal ve akıllı konuşmalar.', '#ff8ad8', '#a24bff'],
    ['🧊', '3D Oluşturma', 'Fikrini üç boyutlu modele dönüştür.', '#ffd76a', '#ff8a3d'],
    ['🎨', 'Görsel Oluşturma', 'Yazdığın tarifi görsele çevir.', '#ff6a8b', '#ff3d7a']
  ];

  function build() {
    var host = d.querySelector('#mainSite') || d.body;
    var anchor = d.getElementById('aethrion-video-guide') || d.getElementById('categories') || d.querySelector('section.hero');
    if (!anchor || d.getElementById('aeLaunch')) return;
    var st = d.createElement('style'); st.id = 'aeLaunchCss'; st.textContent = CSS; d.head.appendChild(st);
    var s = d.createElement('section'); s.id = 'aeLaunch'; s.className = 'ae-keep'; s.setAttribute('aria-labelledby', 'aeLaunchTitle');
    var stars = '';
    for (var i = 0; i < 26; i++) {
      stars += '<i class="aeL-star" aria-hidden="true" style="--x:' + ((i * 37 + 11) % 97) + '%;--y:' + ((i * 53 + 7) % 93) + '%;--s:' + (8 + (i * 7) % 18) + 'px;--t:' + (2.2 + (i % 5) * .7).toFixed(1) + 's;--d:-' + ((i % 7) * .6).toFixed(1) + 's"></i>';
    }
    var cards = ITEMS.map(function (c) {
      return '<article class="aeL-card" style="--c1:' + c[3] + ';--c2:' + c[4] + '"><div class="aeL-ic" aria-hidden="true">' + c[0] + '</div><h3>' + c[1] + '</h3><p>' + c[2] + '</p></article>';
    }).join('');
    s.innerHTML = stars + '<div class="aeL-in">' +
      '<span class="aeL-tag">✦ Çok Yakında · Kendi yapay zekâmız</span>' +
      '<h2 id="aeLaunchTitle"><span class="aeL-gold"><span class="aeL-num">11</span> Modelli</span><br><span class="aeL-gold">AETHRION Yapay Zekâ</span></h2>' +
      '<p class="aeL-sub">Kodlamadan analize, sohbetten 3D ve görsel üretime kadar her işi tek çatı altında, kendi modellerimizle yapın. Yeni model ailemiz geliştirme aşamasında; çok yakında sizlerle.</p>' +
      '<ul class="aeL-pills" aria-label="Geliştirme yaklaşımı"><li>Harici API’ye bağlı olmayacak</li><li>Ollama kullanılmayacak</li><li>Bağımsız altyapı</li><li>Baştan sona özenle kodlanıyor</li></ul>' +
      '<div class="aeL-grid">' + cards + '</div>' +
      '<div class="aeL-cta"><button type="button" class="aeL-btn" data-aeL="start">Ücretsiz Başla</button><button type="button" class="aeL-btn alt" data-aeL="more">Modelleri keşfet</button></div></div>';
    anchor.parentNode.insertBefore(s, anchor);
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-aeL]'); if (!b) return;
      if (b.getAttribute('data-aeL') === 'start') { if (typeof w.openModal === 'function') w.openModal('register'); }
      else { var t = d.getElementById('ecosystem'); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
    });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', build); else build();
})(window);
