/* AETHRION soft logout: sayfayı YENİLEMEDEN, açılış animasyonu göstermeden giriş öncesi ana ekrana döner. */
(function (w) {
  'use strict';
  if (w.__aeSoftLogoutLoaded) return;
  w.__aeSoftLogoutLoaded = true;
  var d = w.document;
  var busy = null;

  function removeAll(sel) {
    Array.prototype.forEach.call(d.querySelectorAll(sel), function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
  }

  function resetUi() {
    var b = d.body, h = d.documentElement;
    if (!b) return;
    Array.prototype.slice.call(b.classList).forEach(function (c) {
      if (c === 'logged-in-user' || c === 'ae-shell-on' || c === 'aethrion-authenticated' ||
          c === 'aethrion-experience-welcome-active' || c.indexOf('aews-') === 0) b.classList.remove(c);
    });
    h.classList.remove('ae-locked');
    ['#aeWorkspaceSidebar', '#aewsMobileToggle', '#aewsMobileShade', '#aethrionExperienceWelcome',
     '#aethrionFeaturesTrigger', '#aethrionExperienceDrawer', '#aethrionExperienceBackdrop',
     '#aeSessionLock', '#splashScreen'].forEach(removeAll);
    var dash = d.getElementById('dashboardArea');
    if (dash) {
      ['visibility', 'opacity', 'pointer-events'].forEach(function (p) { dash.style.removeProperty(p); });
      dash.style.setProperty('display', 'none', 'important');
    }
    var main = d.getElementById('mainSite');
    if (main) { main.style.removeProperty('display'); main.style.display = ''; }
    var auth = d.getElementById('authModal');
    if (auth) { auth.style.display = 'none'; auth.classList.remove('open'); auth.setAttribute('aria-hidden', 'true'); }
    b.style.removeProperty('overflow');
    h.style.removeProperty('overflow');
    try { w.scrollTo(0, 0); } catch (e) {}
  }

  function clearSession() {
    try { w.localStorage.removeItem('aethrion_user'); } catch (e) {}
    try { w.localStorage.removeItem('aethrion_last_activity'); } catch (e) {}
    try { w.sessionStorage.removeItem('aethrion_totp_ok'); } catch (e) {}
    w.currentUser = null;
  }

  w.aethrionSoftLogout = function () {
    if (busy) return busy;
    var P = w.Parse, p;
    try { p = (P && P.User && typeof P.User.logOut === 'function') ? Promise.resolve(P.User.logOut()) : Promise.resolve(); }
    catch (e) { p = Promise.resolve(); }
    busy = p.catch(function () {}).then(function () {
      clearSession();
      resetUi();
      try { w.dispatchEvent(new CustomEvent('emsyllis:auth-state', { detail: { app: 'aethrion', authenticated: false } })); } catch (e) {}
      try { w.dispatchEvent(new CustomEvent('aethrion:logout')); } catch (e) {}
      busy = null;
      return true;
    });
    return busy;
  };
})(window);
