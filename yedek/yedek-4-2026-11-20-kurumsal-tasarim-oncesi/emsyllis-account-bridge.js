/* EMSYLLIS ID destination bridge. Explicit popup-only account linking. */
(function emsyllisDestinationBridge(global) {
  'use strict';
  var ISSUER_ORIGIN = 'https://emsyllis.tech';
  var host = location.hostname;
  var CLIENT = host === 'aethrion.dev' ? 'aethrion' :
    (host === 'sentrix-security.vercel.app' ? 'sentrix' :
    (host === 'tdevkuantum.vercel.app' ? 'tdevkuantum' : ''));
  if (!CLIENT || !global.opener || !new URLSearchParams(location.search).has('emsyllis-link')) return;
  var lastReady = 0;
  function post(type, data) {
    try {
      if (global.opener && !global.opener.closed) global.opener.postMessage(Object.assign({
        source: 'emsyllis-destination-bridge', client: CLIENT, type: type
      }, data || {}), ISSUER_ORIGIN);
    } catch (error) { console.warn('[EMSYLLIS ID] Parent notification failed:', error); }
  }
  async function parseReady() {
    if (!global.Parse || !global.Parse.User || !global.Parse.Cloud || !global.Parse.applicationId) return false;
    try {
      var user = typeof global.Parse.User.currentAsync === 'function'
        ? await global.Parse.User.currentAsync() : global.Parse.User.current();
      return !!user;
    } catch (_) { return false; }
  }
  async function reportStatus() {
    if (!await parseReady()) return post('login-required', { authenticated: false });
    try {
      var result = await global.Parse.Cloud.run('emsyllisGetLinkedIdentity', {});
      post('status', { authenticated: true, linked: !!(result && result.linked),
        linkedAt: result && result.linkedAt ? new Date(result.linkedAt).toISOString() : null });
    } catch (error) { post('error', { code: String(error && error.message || error).slice(0, 120) }); }
  }
  async function completeLink(assertion) {
    if (!await parseReady()) return post('login-required', { authenticated: false });
    if (typeof assertion !== 'string' || assertion.length > 8192) return post('error', { code: 'ASSERTION_INVALID' });
    try {
      var result = await global.Parse.Cloud.run('emsyllisLinkLocalAccount', { assertion: assertion });
      post('linked', { linked: !!(result && result.linked), alreadyLinked: !!(result && result.alreadyLinked) });
    } catch (error) { post('error', { code: String(error && error.message || error).slice(0, 160) }); }
  }
  async function unlink() {
    if (!await parseReady()) return post('login-required', { authenticated: false });
    try {
      var result = await global.Parse.Cloud.run('emsyllisUnlinkLocalAccount', {});
      post('unlinked', { unlinked: !!(result && result.unlinked) });
    } catch (error) { post('error', { code: String(error && error.message || error).slice(0, 160) }); }
  }
  global.addEventListener('message', function (event) {
    if (event.origin !== ISSUER_ORIGIN || event.source !== global.opener) return;
    var data = event.data || {};
    if (data.source !== 'emsyllis-account-center' || data.client !== CLIENT) return;
    if (data.action === 'status') reportStatus();
    if (data.action === 'link') completeLink(data.assertion);
    if (data.action === 'unlink') unlink();
  });
  async function announce() {
    if (!global.opener || global.opener.closed) return;
    var now = Date.now();
    if (now - lastReady < 500) return;
    lastReady = now;
    post('ready', { authenticated: await parseReady() });
  }
  global.addEventListener('emsyllis:auth-state', function (event) {
    if (event && event.detail && event.detail.authenticated) announce();
  });
  global.addEventListener('load', function () {
    [300, 1200, 2600, 5000, 9000].forEach(function (delay) { global.setTimeout(announce, delay); });
  }, { once: true });
  announce();
})(window);
