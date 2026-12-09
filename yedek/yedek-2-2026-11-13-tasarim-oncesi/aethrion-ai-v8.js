/* AETHRION AI paneli: hızlı komut düğmeleri (yalnızca giriş alanını doldurur; gönderme işlevi aynı kalır) */
(function (w, d) {
  'use strict';
  if (w.__aethrionAiV8) return; w.__aethrionAiV8 = true;
  var css = d.createElement('link'); css.rel = 'stylesheet'; css.href = './aethrion-ai-v8.css?v=20261109-ai1'; d.head.appendChild(css);
  var CHIPS = [['📅 @özet', '@özet'], ['📆 @takvim', '@takvim'], ['✉️ @gmail', '@gmail'], ['🐙 @github repos', '@github repos'], ['💻 Python kodu yaz', 'Python ile '], ['🌐 Güncel haber', 'Bugünkü önemli teknoloji haberlerini özetle'], ['📝 Özetle', 'Şunu özetle: ']];
  function mount() {
    var area = d.querySelector('#dashboardAiMessages ~ .ai-input-area'), input = d.getElementById('dashboardAiInput');
    if (!area || !input || d.getElementById('aeAiChips')) return;
    var row = d.createElement('div'); row.id = 'aeAiChips'; row.className = 'ae-ai-chips'; row.setAttribute('aria-label', 'Hızlı komutlar');
    CHIPS.forEach(function (c) { var b = d.createElement('button'); b.type = 'button'; b.textContent = c[0]; b.addEventListener('click', function () { input.value = c[1]; input.focus(); }); row.appendChild(b); });
    area.parentNode.insertBefore(row, area.nextSibling);
  }
  w.setInterval(mount, 700); mount();
})(window, document);
