/* AETHRION Masaüstü paneli — sayfa çerçeve (iframe) yerine panelin içine doğrudan yerleştirilir.
   İçerik tek kaynaktan (aethrion-desktop.html) okunur. + JARVIS Classic için güvenlik ağı. */
(function (w, d) {
  'use strict';
  if (w.__aethrionDesktopPanel) return; w.__aethrionDesktopPanel = true;
  var P = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() {
    if (d.getElementById('aeDkStyles')) return;
    var s = d.createElement('style'); s.id = 'aeDkStyles';
    s.textContent = '.aedk{max-width:980px;margin:0 auto;color:#e2f5f1;font:500 15px/1.6 Inter,system-ui,sans-serif}.aedk .cover{width:100%;height:auto;border-radius:20px;border:1px solid #88c7bc2b;display:block}' +
      '.aedk h1{font-size:28px;margin:18px 0 6px}.aedk h2{font-size:17px;margin:0 0 10px;color:#70e4d7}.aedk p{color:#94b8b1;margin:6px 0}.aedk .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:16px}' +
      '.aedk .card{background:#021914;border:1px solid #88c7bc2b;border-radius:16px;padding:18px}.aedk .card.warn{border-color:#e2be5b66;background:#e2be5b12}.aedk ol{padding-left:20px;margin:0;color:#94b8b1}.aedk li{margin:7px 0}.aedk code{background:#ffffff12;border-radius:6px;padding:1px 6px;color:#caf5ef}' +
      '.aedk .btn,.aedk .aedk-act{display:inline-block;margin:8px 8px 0 0;padding:12px 18px;border-radius:12px;background:linear-gradient(135deg,#007f6e,#00a28e);color:#fff;font:800 14px Inter,system-ui,sans-serif;text-decoration:none;border:0;cursor:pointer}' +
      '.aedk .aedk-act{background:linear-gradient(135deg,#1f9b74,#2bc295)}.aedk table{border-collapse:collapse}.aedk td{padding:4px 12px 4px 0;vertical-align:top;color:#94b8b1}.aedk td:first-child{color:#caf5ef;font-family:ui-monospace,Menlo,monospace;white-space:nowrap}';
    s.textContent += '#aePanelStage .aedk .card{background:#021914!important;color:#e2f5f1!important;border:1px solid #88c7bc2b!important}#aePanelStage .aedk .card.warn{background:#2a2410!important;border-color:#e2be5b66!important}#aePanelStage .aedk h1{color:#effbf8!important}#aePanelStage .aedk h2{color:#70e4d7!important}#aePanelStage .aedk li,#aePanelStage .aedk p,#aePanelStage .aedk td{color:#a9cbc4!important}#aePanelStage .aedk td:first-child{color:#caf5ef!important}#aePanelStage .aedk b{color:#e2f5f1}';
    s.textContent += '#aePanelStage .aedk table,#aePanelStage .aedk .mono,#aePanelStage .aedk tr,#aePanelStage .aedk td,#aePanelStage .aedk tbody{background:transparent!important;box-shadow:none!important;border:0!important;width:auto;height:auto!important;min-height:0!important;padding-top:4px;padding-bottom:4px}#aePanelStage .aedk table{display:table!important}#aePanelStage .aedk tr{display:table-row!important}#aePanelStage .aedk td{display:table-cell!important}#aePanelStage .aedk td:first-child{color:#caf5ef!important}#aePanelStage .aedk pre,#aePanelStage .aedk code{background:#ffffff12!important;color:#caf5ef!important}';
    s.textContent += '.aedk .aedk-cmds{display:flex;flex-direction:column;gap:10px}.aedk .aedk-cmd{display:flex;flex-direction:column;gap:2px;align-items:flex-start}.aedk .aedk-cmd span{color:#94b8b1;font-size:13px}.aedk .aedk-cmd code{white-space:normal;word-break:break-word}';
    d.head.appendChild(s);
  }
  function build(label) {
    css(); var st = P.stage();
    P.setHead(st, label, 'Bilgisayarını onayınla uzaktan yönet', '');
    var body = P.$('.aep-body', st); body.className = 'aep-body'; st.classList.add('on');
    body.innerHTML = '<div class="aedk"><p>Yükleniyor…</p></div>';
    fetch('./aethrion-desktop.html', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('Sayfa alınamadı (' + r.status + ')'); return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), main = doc.querySelector('main');
      if (!main) throw new Error('İçerik bulunamadı');
      main.querySelectorAll('script,iframe,object,embed').forEach(function (n) { n.remove(); });
      var host = body.querySelector('.aedk'); host.innerHTML = main.innerHTML;
      host.querySelectorAll('table').forEach(function (t) {
        var l = d.createElement('div'); l.className = 'aedk-cmds';
        t.querySelectorAll('tr').forEach(function (r) { var c = r.children, it = d.createElement('div'); it.className = 'aedk-cmd'; var k = d.createElement('code'); k.textContent = c[0] ? c[0].textContent : ''; var v = d.createElement('span'); v.textContent = c[1] ? c[1].textContent : ''; it.appendChild(k); it.appendChild(v); l.appendChild(it); });
        t.parentNode.replaceChild(l, t);
      });
      var act = d.createElement('button'); act.type = 'button'; act.className = 'aedk-act'; act.textContent = '🔗 Ajanı bağla (kod üret)';
      act.addEventListener('click', function () { if (typeof w.__aethrionOpenDesk === 'function') w.__aethrionOpenDesk(); else P.note('JARVIS yükleniyor, birkaç saniye sonra tekrar dene.', 'warning'); });
      var dl = host.querySelector('.dl'); if (dl) dl.appendChild(act); else host.insertBefore(act, host.children[2] || null);
    }).catch(function (e) { body.innerHTML = '<div class="aedk"><div class="card warn"><h2>Sayfa yüklenemedi</h2><p>' + esc(e && e.message) + '</p><a class="btn" href="./aethrion-desktop.html" target="_blank" rel="noopener">Yeni sekmede aç</a></div></div>'; });
    return true;
  }
  (function reg(n) { P = w.__aethrionPanels; if (P && P.builtin) { P.builtin['AETHRION Masaüstü'] = build; } else if (n < 40) w.setTimeout(function () { reg(n + 1); }, 250); })(0);

  /* JARVIS Classic açılmazsa yeni JARVIS'e geç (boş ekran bırakma) */
  function guardClassic() {
    var f = w.openJarvisPanel; if (typeof f !== 'function' || f.__aeGuard) return;
    var g = function () {
      var r = f.apply(this, arguments);
      w.setTimeout(function () {
        var o = d.getElementById('jarvisOverlay'), vis = o && w.getComputedStyle(o).display !== 'none' && o.getBoundingClientRect().width > 50;
        if (r === false || !vis) { var l = d.querySelector('.ae-jv-launcher'); if (l && !d.querySelector('#aeJvPanel:not([hidden])')) { if (typeof w.showNotification === 'function') w.showNotification('Klasik JARVIS açılamadı; yeni JARVIS açılıyor.', 'warning'); l.click(); } }
      }, 700);
      return r;
    };
    g.__aeGuard = true; w.openJarvisPanel = g;
  }
  [0, 1500, 4000, 8000].forEach(function (t) { w.setTimeout(guardClassic, t); }); w.setInterval(guardClassic, 6000);
})(window, document);
