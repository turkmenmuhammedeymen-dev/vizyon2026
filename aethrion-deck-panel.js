/* AETHRION Stream Deck paneli: giriş yaptıktan sonra yan menüdeki özellik listesinden açılır.
   Panel, sayfadan ayrılmadan tam ekran bir katman içinde Stream Deck'i (streamdeck.html) gösterir; hesap oturumu ortaktır. */
(function (w, d) {
  'use strict';
  if (w.openStreamDeckPanel) return;
  var layer = null, lastFocus = null;
  function close() { if (!layer) return; layer.remove(); layer = null; d.removeEventListener('keydown', onKey, true); d.body.style.overflow = ''; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (_) {} } }
  function onKey(e) { if (e.key === 'Escape' && layer && !(layer.querySelector('iframe') && d.activeElement === layer.querySelector('iframe'))) close(); }
  w.openStreamDeckPanel = function () {
    if (layer) return;
    lastFocus = d.activeElement;
    layer = d.createElement('div'); layer.id = 'aethrionDeckPanel'; layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', 'AETHRION Stream Deck');
    layer.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#07090c;display:flex;flex-direction:column';
    var bar = d.createElement('div'); bar.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #1fe0a133;color:#e6fff6;font:700 14px system-ui';
    var t = d.createElement('span'); t.textContent = '🎛 AETHRION Stream Deck'; t.style.flex = '1';
    var nw = d.createElement('a'); nw.href = './streamdeck.html'; nw.target = '_blank'; nw.rel = 'noopener'; nw.textContent = 'Ayrı sayfada aç ↗'; nw.style.cssText = 'color:#1fe0a1;font-weight:600;text-decoration:none;font-size:13px';
    var x = d.createElement('button'); x.type = 'button'; x.textContent = '✕ Kapat'; x.setAttribute('aria-label', 'Stream Deck panelini kapat'); x.style.cssText = 'background:#11312b;color:#e6fff6;border:1px solid #1fe0a144;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer'; x.onclick = close;
    bar.appendChild(t); bar.appendChild(nw); bar.appendChild(x);
    var fr = d.createElement('iframe'); fr.src = './streamdeck.html?embed=1'; fr.title = 'AETHRION Stream Deck'; fr.allow = 'fullscreen; geolocation; screen-wake-lock; clipboard-write'; fr.style.cssText = 'flex:1;border:0;width:100%;background:#07090c';
    layer.appendChild(bar); layer.appendChild(fr); d.body.appendChild(layer); d.body.style.overflow = 'hidden'; d.addEventListener('keydown', onKey, true); x.focus();
  };
  w.closeStreamDeckPanel = close;
})(window, document);
