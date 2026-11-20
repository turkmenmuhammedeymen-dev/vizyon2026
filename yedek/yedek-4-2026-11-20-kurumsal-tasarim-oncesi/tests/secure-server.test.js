// aethrion-secure.js: TOTP + oturum yönetimi + anket listesi (sahte Parse ile)
const assert = require('assert'), crypto = require('crypto');
const db = { AethrionTotp: [], _Session: [], Poll: [] }; let idc = 1;
function Obj(cls) { this.cls = cls; this.d = {}; this.id = null; }
Obj.prototype.set = function (k, v) { this.d[k] = v; return this; }; Obj.prototype.get = function (k) { return this.d[k]; };
Obj.prototype.setACL = function () {}; Obj.prototype.save = async function () { if (!this.id) { this.id = 'i' + (idc++); (db[this.cls] = db[this.cls] || []).push(this); } return this; };
Obj.prototype.destroy = async function () { db[this.cls] = db[this.cls].filter(x => x !== this); };
function Q(cls) { this.cls = cls; this.f = []; } Q.prototype.equalTo = function (k, v) { this.f.push([k, v]); }; Q.prototype.limit = Q.prototype.descending = function () {};
Q.prototype.find = async function () { return (db[this.cls] || []).filter(o => this.f.every(([k, v]) => (k === 'user' ? o.d.user === v : o.d[k] === v))); };
Q.prototype.first = async function () { return (await this.find())[0] || null; };
const defs = {}; global.Parse = { Object: Obj, Query: Q, ACL: function () {}, Cloud: { define: (n, f) => { defs[n] = f; } } };
const m = require('../back4app/aethrion-secure.js')({});
function U(id, tok) { const d = { email: id + '@x.com' }; return { id, get: k => d[k], set: (k, v) => { d[k] = v; }, save: async () => {}, getSessionToken: () => tok }; }
const call = (n, user, params) => defs[n]({ user, params: params || {} });
(async () => {
  const u = U('u1', 'r:tokA');
  // b32 + hotp RFC 4226 test vektörü (secret "12345678901234567890")
  const sec = m.b32encode(Buffer.from('12345678901234567890')); assert.strictEqual(m.hotp(sec, 0), '755224'); assert.strictEqual(m.hotp(sec, 1), '287082'); console.log('ok HOTP RFC vektörü');
  await assert.rejects(call('aethrionTotpStatus', null), /OTURUM_KAPALI/);
  assert.strictEqual((await call('aethrionTotpStatus', u)).enabled, false);
  assert.strictEqual(await global.__aethrionTotpBlock(u), '');
  const su = await call('aethrionTotpSetup', u); assert(/^[A-Z2-7]{32}$/.test(su.secret) && /^otpauth:\/\/totp\//.test(su.otpauth)); console.log('ok kurulum');
  await assert.rejects(call('aethrionTotpEnable', u, { code: '000000' }), /hatalı/);
  const code = m.hotp(su.secret, Math.floor(Date.now() / 30000));
  const en = await call('aethrionTotpEnable', u, { code }); assert.strictEqual(en.backupCodes.length, 8); assert.strictEqual(u.get('totp_enabled'), true); console.log('ok etkinleştirme + yedek kodlar');
  assert.strictEqual(await global.__aethrionTotpBlock(u), '', 'etkinleştiren oturum doğrulanmış');
  const other = U('u1', 'r:tokB'); other.set('totp_enabled', true);
  assert(/İki adımlı/.test(await global.__aethrionTotpBlock(other))); console.log('ok başka oturum engellenir');
  await assert.rejects(call('aethrionTotpVerify', other, { code: 'yanlis' }), /hatalı/);
  await call('aethrionTotpVerify', other, { code: en.backupCodes[0] }); assert.strictEqual(await global.__aethrionTotpBlock(other), ''); console.log('ok yedek kodla doğrulama');
  const third = U('u1', 'r:tokC'); third.set('totp_enabled', true);
  await assert.rejects(call('aethrionTotpVerify', third, { code: en.backupCodes[0] }), /hatalı/); console.log('ok yedek kod tek kullanımlık');
  // replay: aynı TOTP kodu ikinci kez kullanılamaz
  await assert.rejects(call('aethrionTotpVerify', third, { code }), /hatalı/); console.log('ok TOTP tekrar kullanımı reddedilir');
  // oturum yönetimi
  [['sessAAAAAA', 'r:tokA'], ['sessBBBBBB', 'r:tokB'], ['sessCCCCCC', 'r:tokC']].forEach(([id, t]) => { const s = new Obj('_Session'); s.set('user', u); s.set('sessionToken', t); s.set('createdWith', { action: 'login' }); s.set('createdAt', new Date()); db._Session.push(s); s.id = id; });
  const ls = await call('aethrionSessionList', u); assert.strictEqual(ls.sessions.length, 3); assert.strictEqual(ls.sessions.filter(s => s.current).length, 1); console.log('ok oturum listesi');
  await assert.rejects(call('aethrionSessionRevoke', u, { id: 'yok123' }), /bulunamadı/);
  await call('aethrionSessionRevoke', u, { id: 'sessCCCCCC' }); assert.strictEqual(db._Session.length, 2);
  const ro = await call('aethrionSessionRevokeOthers', u); assert.strictEqual(ro.revoked, 1); assert.strictEqual(db._Session[0].get('sessionToken'), 'r:tokA'); console.log('ok oturum sonlandırma');
  const un = U('u1', 'r:tokZ'); un.set('totp_enabled', true);
  await assert.rejects(call('aethrionSessionRevokeOthers', un), /İki adımlı/); console.log('ok doğrulanmamış oturum başkalarını atamaz');
  // kapatma
  await assert.rejects(call('aethrionTotpDisable', u, { code: '123456' }), /hatalı/);
  const dis = await call('aethrionTotpDisable', u, { code: en.backupCodes[1] }); assert(dis.success); assert.strictEqual(u.get('totp_enabled'), false); console.log('ok kapatma');
  // anketler
  const mkp = (q, act, end, voters) => { const p = new Obj('Poll'); p.set('question', q); p.set('options', ['a', 'b']); p.set('votes', [2, 1]); p.set('voters', voters || []); p.set('is_active', act); p.set('end_date', end); p.id = 'p' + q; db.Poll.push(p); };
  mkp('1', true, new Date(Date.now() + 1e7), ['u1']); mkp('2', true, new Date(Date.now() + 1e7)); mkp('3', false, new Date(Date.now() - 1e7)); mkp('4', true, new Date(Date.now() - 1e3));
  const pl = await call('getPolls', u); assert.strictEqual(pl.active.length, 2); assert.strictEqual(pl.ended.length, 2); assert.strictEqual(pl.active[0].voted, true); assert.strictEqual(pl.active[1].voted, false); assert.strictEqual(pl.active[0].total, 3);
  console.log('ok çoklu anket listesi'); console.log('TÜM SECURE TESTLERİ GEÇTİ');
})().catch(e => { console.error(e); process.exit(1); });
