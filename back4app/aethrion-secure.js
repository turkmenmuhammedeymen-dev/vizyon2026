/*
 * AETHRION Secure (Kasım 2026): oturum/cihaz yönetimi, iki adımlı doğrulama (TOTP) ve çoklu anket listesi.
 * main.js içinde, aethrion-suite.js sonrası require edilir. Gizli veriler yalnızca sunucuda (özel ACL'li sınıf) tutulur.
 */
'use strict';
const nodeCrypto = require('crypto');

module.exports = function installAethrionSecure(S) {
  S = S || {};
  const MASTER = { useMasterKey: true };
  const enforceRateLimitStrict = S.enforceRateLimitStrict || (async () => true);
  const rlKey = S.rateLimitKey || ((scope, id) => scope + ':' + id);
  const sha = t => nodeCrypto.createHash('sha256').update(String(t)).digest('hex');
  const need = (req) => { if (!req.user) throw new Error('OTURUM_KAPALI: Giriş yapmalısınız.'); return req.user; };
  const tokenOf = (u) => { try { return (u.getSessionToken && u.getSessionToken()) || ''; } catch (e) { return ''; } };
  const privateACL = () => new Parse.ACL();
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function b32encode(buf) {
    let bits = 0, val = 0, out = '';
    for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
    if (bits > 0) out += B32[(val << (5 - bits)) & 31];
    return out;
  }
  function b32decode(s) {
    let bits = 0, val = 0; const out = [];
    for (const c of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) { val = (val << 5) | B32.indexOf(c); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
    return Buffer.from(out);
  }
  function hotp(secret, counter) {
    const b = Buffer.alloc(8); b.writeUInt32BE(Math.floor(counter / 4294967296), 0); b.writeUInt32BE(counter >>> 0, 4);
    const h = nodeCrypto.createHmac('sha1', b32decode(secret)).update(b).digest();
    const o = h[h.length - 1] & 15;
    const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
    return String(n % 1000000).padStart(6, '0');
  }
  function checkCode(secret, code, lastCounter, now) {
    const c = String(code || '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(c)) return 0;
    const step = Math.floor((now || Date.now()) / 30000);
    for (let d = -1; d <= 1; d++) {
      const k = step + d;
      if (k > (lastCounter || 0) && nodeCrypto.timingSafeEqual(Buffer.from(hotp(secret, k)), Buffer.from(c))) return k;
    }
    return 0;
  }
  async function row(userId) { const q = new Parse.Query('AethrionTotp'); q.equalTo('user_id', userId); return q.first(MASTER); }
  async function limit(user, name, max, ms) { await enforceRateLimitStrict(rlKey(name, user.id), max, ms); }

  // Çağıran taraflar (spend vb.) için: 2FA açık hesapta oturum doğrulanmadıysa engel mesajı döner.
  global.__aethrionTotpBlock = async function (user) {
    if (!user || user.get('totp_enabled') !== true) return '';
    const r = await row(user.id);
    if (!r || r.get('enabled') !== true) return '';
    const t = tokenOf(user); if (!t) return '';
    return (r.get('ok') || []).indexOf(sha(t)) !== -1 ? '' : 'İki adımlı doğrulama gerekli: Güvenlik panelinden doğrulama kodunu gir.';
  };

  Parse.Cloud.define('aethrionTotpStatus', async (req) => {
    const u = need(req); const r = await row(u.id);
    const enabled = !!(r && r.get('enabled') === true);
    return { enabled, verified: enabled ? (await global.__aethrionTotpBlock(u)) === '' : true, backupLeft: enabled ? (r.get('backup') || []).length : 0 };
  });

  Parse.Cloud.define('aethrionTotpSetup', async (req) => {
    const u = need(req); await limit(u, 'aethrionTotpSetup', 8, 3600000);
    let r = await row(u.id);
    if (r && r.get('enabled') === true) throw new Error('İki adımlı doğrulama zaten açık.');
    const secret = b32encode(nodeCrypto.randomBytes(20));
    if (!r) { r = new Parse.Object('AethrionTotp'); r.setACL(privateACL()); r.set('user_id', u.id); }
    r.set('secret', secret); r.set('enabled', false); r.set('last', 0); r.set('ok', []); r.set('backup', []);
    await r.save(null, MASTER);
    const label = encodeURIComponent('AETHRION:' + String(u.get('email') || u.id));
    return { secret, otpauth: 'otpauth://totp/' + label + '?secret=' + secret + '&issuer=AETHRION&digits=6&period=30' };
  });

  Parse.Cloud.define('aethrionTotpEnable', async (req) => {
    const u = need(req); await limit(u, 'aethrionTotpVerify', 8, 600000);
    const r = await row(u.id);
    if (!r || !r.get('secret')) throw new Error('Önce kurulumu başlat.');
    if (r.get('enabled') === true) throw new Error('İki adımlı doğrulama zaten açık.');
    const k = checkCode(r.get('secret'), req.params.code, r.get('last'));
    if (!k) throw new Error('Kod hatalı. Telefondaki güncel 6 haneli kodu gir.');
    const codes = []; for (let i = 0; i < 8; i++) codes.push(nodeCrypto.randomBytes(5).toString('hex'));
    r.set('enabled', true); r.set('last', k); r.set('backup', codes.map(sha));
    const t = tokenOf(u); r.set('ok', t ? [sha(t)] : []);
    await r.save(null, MASTER);
    u.set('totp_enabled', true); await u.save(null, MASTER);
    return { success: true, backupCodes: codes };
  });

  Parse.Cloud.define('aethrionTotpVerify', async (req) => {
    const u = need(req); await limit(u, 'aethrionTotpVerify', 8, 600000);
    const r = await row(u.id);
    if (!r || r.get('enabled') !== true) return { success: true, enabled: false };
    const raw = String(req.params.code || '').trim().toLowerCase();
    let good = false;
    if (/^\d{6}$/.test(raw.replace(/\s/g, ''))) { const k = checkCode(r.get('secret'), raw, r.get('last')); if (k) { r.set('last', k); good = true; } }
    else { const h = sha(raw), b = r.get('backup') || []; if (b.indexOf(h) !== -1) { r.set('backup', b.filter(x => x !== h)); good = true; } }
    if (!good) throw new Error('Kod hatalı.');
    const t = tokenOf(u); const ok = (r.get('ok') || []).slice(-19); if (t) ok.push(sha(t)); r.set('ok', ok);
    await r.save(null, MASTER);
    return { success: true, backupLeft: (r.get('backup') || []).length };
  });

  Parse.Cloud.define('aethrionTotpDisable', async (req) => {
    const u = need(req); await limit(u, 'aethrionTotpVerify', 8, 600000);
    const r = await row(u.id);
    if (!r || r.get('enabled') !== true) return { success: true };
    const raw = String(req.params.code || '').trim().toLowerCase();
    let good = false;
    if (/^\d{6}$/.test(raw.replace(/\s/g, ''))) good = !!checkCode(r.get('secret'), raw, r.get('last'));
    else good = (r.get('backup') || []).indexOf(sha(raw)) !== -1;
    if (!good) throw new Error('Kod hatalı; iki adımlı doğrulama kapatılmadı.');
    await r.destroy(MASTER); u.set('totp_enabled', false); await u.save(null, MASTER);
    return { success: true };
  });

  // ---- oturumlar / cihazlar
  async function mySessions(u) { const q = new Parse.Query('_Session'); q.equalTo('user', u); q.limit(100); q.descending('createdAt'); return q.find(MASTER); }
  Parse.Cloud.define('aethrionSessionList', async (req) => {
    const u = need(req); const me = tokenOf(u); const list = await mySessions(u);
    return { sessions: list.map(s => { const ca = s.get('createdWith') || {}; const cw = ca.action ? (ca.action + (ca.authProvider ? ' · ' + ca.authProvider : '')) : 'oturum'; return { id: s.id, createdAt: s.get('createdAt'), expiresAt: s.get('expiresAt') || null, via: String(cw).slice(0, 60), device: String(s.get('installationId') || '').slice(0, 8), current: !!me && s.get('sessionToken') === me }; }) };
  });
  Parse.Cloud.define('aethrionSessionRevoke', async (req) => {
    const u = need(req); await limit(u, 'aethrionSessionRevoke', 30, 600000);
    if (await global.__aethrionTotpBlock(u)) throw new Error('İki adımlı doğrulama gerekli.');
    const id = String(req.params.id || ''); if (!/^[A-Za-z0-9]{6,20}$/.test(id)) throw new Error('Geçersiz oturum.');
    const s = (await mySessions(u)).find(x => x.id === id); if (!s) throw new Error('Oturum bulunamadı.');
    await s.destroy(MASTER); return { success: true };
  });
  Parse.Cloud.define('aethrionSessionRevokeOthers', async (req) => {
    const u = need(req); await limit(u, 'aethrionSessionRevoke', 30, 600000);
    if (await global.__aethrionTotpBlock(u)) throw new Error('İki adımlı doğrulama gerekli.');
    const me = tokenOf(u); let n = 0;
    for (const s of await mySessions(u)) { if (me && s.get('sessionToken') === me) continue; await s.destroy(MASTER); n++; }
    return { success: true, revoked: n };
  });

  // ---- anket listesi (çoklu aktif + biten anketler)
  Parse.Cloud.define('getPolls', async (req) => {
    const q = new Parse.Query('Poll'); q.descending('createdAt'); q.limit(30);
    const now = Date.now(), uid = req.user ? req.user.id : '', active = [], ended = [];
    for (const p of await q.find(MASTER)) {
      const opts = p.get('options') || [], votes = (p.get('votes') || []).map(v => Number(v) || 0), end = p.get('end_date');
      const over = p.get('is_active') !== true || (end && new Date(end).getTime() < now);
      const item = { id: p.id, question: p.get('question'), options: opts, votes, total: votes.reduce((a, b) => a + b, 0), voted: !!uid && (p.get('voters') || []).indexOf(uid) !== -1, end_date: end || null };
      (over ? ended : active).push(item);
    }
    return { active: active.slice(0, 5), ended: ended.slice(0, 10) };
  });

  return { b32encode, b32decode, hotp, checkCode };
};
