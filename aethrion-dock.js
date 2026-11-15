/* AETHRION yan dock çubuğu: AI ve JARVIS panelleri konsol gibi sağ yana oturur, site daralır.
   Üstteki düğmeler aç/kapat (toggle) çalışır. Dar ekranda (≤900px) paneller eski davranışta kalır. */
(function (w, d) {
  'use strict';
  if (w.__aethrionDock) return; w.__aethrionDock = true;
  var bar = null;
  function wide() { return w.innerWidth > 900; }
  function api() { return w.__aeDockApi || null; }
  function aiOpen() { return d.body.classList.contains('ae-ai-dock'); }
  function jvPanel() { return d.getElementById('aeJvPanel'); }
  function jvOpen() { var p = jvPanel(); return !!p && !p.hidden; }
  function loggedIn() { return d.body.classList.contains('ae-shell-on'); }
  function applyJv() {
    var on = jvOpen() && wide(), a = api();
    if (d.body.classList.contains('ae-jv-dock') !== on) d.body.classList.toggle('ae-jv-dock', on);
    if (on && a) { var w0 = a.width(); if (d.documentElement.style.getPropertyValue('--ae-dock-w') !== w0 + 'px') a.setWidth(w0); var p = jvPanel(); if (p) { if (p.classList.contains('is-expanded')) p.classList.remove('is-expanded'); a.grip(p); } }
    if (!on && !aiOpen() && d.documentElement.style.getPropertyValue('--ae-dock-w')) d.documentElement.style.removeProperty('--ae-dock-w');
  }
  function setJv(open) {
    var p = jvPanel(), l = d.querySelector('.ae-jv-launcher'); if (!p || !l) return false;
    if (open) { if (aiOpen() && typeof w.closeVizyonAlPanel === 'function') w.closeVizyonAlPanel(); if (p.hidden) l.click(); }
    else if (!p.hidden) { var c = d.getElementById('aeJvClose'); if (c) c.click(); else p.hidden = true; }
    applyJv(); sync(); return true;
  }
  w.__aeDockJv = setJv;
  function toggleAI() {
    if (aiOpen()) { if (typeof w.closeVizyonAlPanel === 'function') w.closeVizyonAlPanel(); }
    else if (typeof w.openAethrionAIDock === 'function') { setJv(false); w.openAethrionAIDock(); }
    sync();
  }
  function toggleJv() { setJv(!jvOpen()); }
  function build() {
    if (bar) return bar;
    bar = d.createElement('div'); bar.id = 'aeDockBar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Yan panel düğmeleri');
    bar.innerHTML = '<button type="button" data-k="ai" aria-pressed="false" title="AETHRION AI paneli (aç / kapat)">✨ AI</button><button type="button" data-k="jv" aria-pressed="false" title="JARVIS paneli (aç / kapat)">🎙 JARVIS</button>';
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.getAttribute('data-k') === 'ai') toggleAI(); else toggleJv(); });
    d.body.appendChild(bar); return bar;
  }
  function sync() {
    var show = loggedIn(); if (!show) { if (bar) bar.hidden = true; return; }
    build(); bar.hidden = false;
    var a = aiOpen(), j = jvOpen() && d.body.classList.contains('ae-jv-dock');
    bar.querySelector('[data-k="ai"]').setAttribute('aria-pressed', String(a));
    bar.querySelector('[data-k="jv"]').setAttribute('aria-pressed', String(j || jvOpen()));
    
  }
  new MutationObserver(function () { sync(); if (jvPanel()) applyJv(); }).observe(d.body, { attributes: true, attributeFilter: ['class'] });
  function watchPanel(n) {
    var p = jvPanel();
    if (p) { new MutationObserver(function () { applyJv(); sync(); }).observe(p, { attributes: true, attributeFilter: ['hidden', 'class'] }); applyJv(); sync(); }
    else if (n < 40) w.setTimeout(function () { watchPanel(n + 1); }, 750);
  }
  watchPanel(0); w.addEventListener('resize', function () { applyJv(); sync(); }); sync();
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (aiOpen() || (jvOpen() && d.body.classList.contains('ae-jv-dock'))) && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) { if (aiOpen()) toggleAI(); else toggleJv(); } });
})(window, document);
