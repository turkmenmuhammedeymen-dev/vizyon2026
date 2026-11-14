/* AETHRION workspace router.
 * The homepage's legacy 28-model chat panel is the actual chat UI; do not route
 * the primary AI button to the marketing/catalog page.
 */
(function (w, d) {
  'use strict';
  if (w.__aethrionWorkspaceLauncher) return;
  w.__aethrionWorkspaceLauncher = true;
  var panel = null;
  var priorOverflow = '';

  function node(id) { return d.getElementById(id); }
  function notify(message, type) {
    if (typeof w.showNotification === 'function') {
      try { w.showNotification(message, type || 'warning'); return; } catch (_) {}
    }
    console.warn('[AETHRION workspace]', message);
  }
  // Panel ölçülerini style.css belirler; burada ikinci bir görünüm zorlaması uygulanmaz.
  function installStyles() {}
  function getPanel() {
    panel = node('vizyonAlPanel');
    if (!panel) return null;
    installStyles();
    return panel;
  }
  function showChat(kind) {
    var p = getPanel();
    if (!p) {
      notify('Eski AETHRION sohbet paneli bulunamadı. index.html içindeki #vizyonAlPanel bağlantısı eksik.', 'error');
      return false;
    }
    priorOverflow = d.body.style.overflow || '';
    p.classList.remove('ae-fullscreen-ai');
    p.classList.add('open');
    p.style.setProperty('display', 'flex', 'important');
    p.style.setProperty('visibility', 'visible', 'important');
    p.style.setProperty('opacity', '1', 'important');
    p.style.setProperty('pointer-events', 'auto', 'important');
    var title = p.querySelector('.vz-title');
    if (title) title.textContent = kind === 'agents' ? 'AETHRION AGENTS' : 'AETHRION AI';
    var responsibility = node('aaResponsibilityArea');
    var main = node('vzMainArea');
    if (kind === 'agents') {
      if (responsibility) { responsibility.hidden = false; responsibility.style.removeProperty('display'); }
      if (main) main.style.setProperty('display', 'none', 'important');
    } else {
      // Normal chat is available without enabling screen-reading or agent actions.
      if (responsibility) { responsibility.hidden = true; responsibility.style.setProperty('display', 'none', 'important'); }
      if (main) main.style.setProperty('display', 'flex', 'important');
      var screenRead = node('vzScreenReadBtn');
      if (screenRead) {
        screenRead.setAttribute('aria-label', 'Ekran okuma Agents modunda kullanılabilir');
        screenRead.title = 'Ekran okuma için AETHRION Agents modunu açın';
      }
    }
    if (kind === 'ai' && typeof w.refreshAethrionAIQuota === 'function') w.refreshAethrionAIQuota();
    var chat = node('vzChat');
    if (chat && chat.children.length <= 1) {
      var first = chat.querySelector('.vz-msg.bot');
      if (first) {
        first.innerHTML = kind === 'agents'
          ? '<div class="vz-role">✨ AETHRION AGENTS · 28 MODEL</div><div class="vz-message-body">AETHRION Agents alanına hoş geldin. Ajan araçları ve ekran izinleri için önce sorumluluk onayını tamamla.</div>'
          : '<div class="vz-role">✨ AETHRION AI · 28 MODEL</div><div class="vz-message-body">Merhaba! 13 Ollama + 7 NVIDIA NIM + 8 bulut API olmak üzere 28 modelle çalışan AETHRION AI sohbetine hoş geldin. Ücretsiz kullanım hakkı: misafir günde 25, üye günde 100 mesajdır. Mesajını yazıp Gönder düğmesine basabilirsin.</div>';
      }
    }
    if (kind === 'ai' && typeof w.refreshAethrionAIQuota === 'function') w.refreshAethrionAIQuota();
    var input = node('vzInput');
    if (input) w.setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (_) {} }, 80);
    return true;
  }
  /* Konsol gibi alta oturan AI: sayfa üstüne binmez, içerik küçülür; kapanınca eski boy. */
  var DOCK_KEY = 'aeAiDockH';
  function dockH() { var v = 0; try { v = parseInt(w.localStorage.getItem(DOCK_KEY), 10) || 0; } catch (_) {} var max = Math.round(w.innerHeight * 0.8); return Math.max(300, Math.min(max, v || Math.round(w.innerHeight * 0.58))); }
  function setDockH(px) { d.documentElement.style.setProperty('--ae-dock-h', px + 'px'); try { w.localStorage.setItem(DOCK_KEY, String(px)); } catch (_) {} }
  function undock() { d.body.classList.remove('ae-ai-dock'); d.documentElement.style.removeProperty('--ae-dock-h'); }
  function dockHandle(p) {
    if (p.querySelector('.ae-dock-grip')) return;
    var g = d.createElement('div'); g.className = 'ae-dock-grip'; g.setAttribute('role', 'separator'); g.setAttribute('aria-label', 'Yüksekliği ayarla'); g.title = 'Sürükleyerek yüksekliği ayarla';
    p.insertBefore(g, p.firstChild);
    g.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (_) {}
      function mv(ev) { var h = Math.round(w.innerHeight - ev.clientY); setDockH(Math.max(300, Math.min(Math.round(w.innerHeight * 0.8), h))); }
      function up() { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); }
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up);
    });
  }
  w.openAethrionAIDock = function () {
    var ok = w.openFullAIPanel(); if (!ok) return false;
    var p = getPanel(); dockHandle(p); setDockH(dockH());
    d.body.classList.add('ae-ai-dock'); d.body.style.overflow = priorOverflow;
    return true;
  };
  function close() {
    undock();
    var p = getPanel();
    if (p) {
      p.classList.remove('open', 'ae-fullscreen-ai');
      p.style.setProperty('display', 'none', 'important');
      p.style.removeProperty('visibility');
      p.style.removeProperty('opacity');
      p.style.removeProperty('pointer-events');
    }
    d.body.style.overflow = priorOverflow;
    return true;
  }

  // Keep the legacy chat UI and its existing IDs; only change its presentation/routing.
  w.openVoiceChatFullscreen = function () {
    var p=node('aaVoiceFullscreen');
    if(!p){notify('Tam ekran sesli sohbet paneli index.html içinde bulunamadı.','error');return false;}
    if(!node('aaVoiceMicBtn')){
      var mic=d.createElement('button');mic.type='button';mic.id='aaVoiceMicBtn';mic.setAttribute('aria-pressed','false');
      mic.textContent='🎤 Konuşmaya başla';
      mic.style.cssText='display:block;margin:22px auto 28px;padding:14px 24px;border:1px solid rgba(212,175,55,.45);border-radius:999px;background:linear-gradient(135deg,rgba(212,175,55,.18),rgba(124,92,255,.16));color:inherit;font-weight:700;cursor:pointer';
      mic.addEventListener('click',function(){if(typeof w.toggleAethrionVoiceInput==='function')w.toggleAethrionVoiceInput();});
      p.appendChild(mic);
    }
    p.style.setProperty('display','flex','important');p.classList.add('open','active');
    p.setAttribute('aria-hidden','false');d.body.style.overflow='hidden';
    return true;
  };
  w.closeVoiceChatFullscreen = function () {
    var p=node('aaVoiceFullscreen');if(p){p.style.setProperty('display','none','important');p.classList.remove('open','active');p.setAttribute('aria-hidden','true');}
    try{if(w.speechSynthesis)w.speechSynthesis.cancel();var mic=node('aaVoiceMicBtn');if(mic&&typeof mic.click==='function'&&mic.getAttribute('aria-pressed')==='true')mic.click();}catch(_){}
    d.body.style.overflow='';return true;
  };
  w.startJarvisMode = function () {
    var p=node('aethrionJarvisOverlay');
    if(p){p.style.setProperty('display','flex','important');p.classList.add('open','active');p.setAttribute('aria-hidden','false');d.body.style.overflow='hidden';return true;}
    var launcher=d.querySelector('.ae-jv-launcher');
    if(launcher){launcher.click();return true;}
    notify('JARVIS tam ekran paneli bulunamadı.','error');return false;
  };
  w.openFullAIPanel = function () {
    var opened = showChat('ai');
    if (opened && !w.__aethrionAIHistoryLoaded && typeof w.loadConversationHistory === 'function') {
      w.__aethrionAIHistoryLoaded = true;
      w.__aethrionAIHistoryPromise = w.loadConversationHistory();
    }
    return opened;
  };
  w.openFullAIPanel = function () {
    undock();
    var opened = showChat('ai');
    if (opened && !w.__aethrionAIHistoryLoaded && typeof w.loadConversationHistory === 'function') {
      w.__aethrionAIHistoryLoaded = true;
      w.__aethrionAIHistoryPromise = Promise.resolve(w.loadConversationHistory()).catch(function (error) {
        w.__aethrionAIHistoryLoaded = false;
        console.warn('[AETHRION AI] Conversation history could not be loaded:', error);
        return false;
      });
    }
    return opened;
  };
  w.openAethrionAI = w.openFullAIPanel;
  w.openAethrionAlPanel = w.openFullAIPanel;
  w.openVizyonAlPanel = w.openAethrionAlPanel;
  w.openAethrionAgentsPanel = function () { return showChat('ai'); };
  w.openKocPanel = function () {
    var koc = node('kocPanelOverlay');
    if (koc) { koc.classList.add('open'); koc.style.setProperty('display', 'flex', 'important'); return true; }
    notify('AETHRION Coach paneli bulunamadı.', 'error');
    return false;
  };
  w.closeAethrionWorkspace = close;
  w.closeVizyonAlPanel = close;
  w.closeAethrionAlPanel = close;
  w.startVizyonAl = function () {
    var check = node('aaResponsibilityCheckbox');
    if (!check || !check.checked) {
      notify('AETHRION Agents modunu başlatmak için sorumluluk onayını işaretleyin.', 'warning');
      return false;
    }
    var responsibility = node('aaResponsibilityArea');
    var main = node('vzMainArea');
    if (responsibility) responsibility.style.setProperty('display', 'none', 'important');
    if (main) main.style.setProperty('display', 'flex', 'important');
    return true;
  };
  w.showDownloadOptions = w.showDownloadOptions || function () {
    notify('Uygulama indirme bağlantısı bu sürümde tanımlı değil.', 'warning');
    return false;
  };

  // Legacy links may still point to these pages; intercept them only when appropriate.
  d.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target.toLowerCase() === '_blank') return;
    var url;
    try { url = new URL(link.getAttribute('href') || '', w.location.href); } catch (_) { return; }
    if (url.origin !== w.location.origin) return;
    var path = url.pathname.toLowerCase().replace(/\/+$/, '');
    if (path.endsWith('/aethrion-ai.html')) { event.preventDefault(); event.stopImmediatePropagation(); w.openFullAIPanel(); }
    else if (path.endsWith('/aethrion-assistant.html')) { event.preventDefault(); event.stopImmediatePropagation(); w.openAethrionAgentsPanel(); } else if (path.endsWith('/vizyon-al.html')) { event.preventDefault(); event.stopImmediatePropagation(); w.openFullAIPanel(); }
  }, true);

  d.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && panel && panel.classList.contains('open')) close();
  });
})(window, document);
