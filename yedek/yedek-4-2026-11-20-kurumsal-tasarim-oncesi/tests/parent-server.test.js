// Ebeveyn kontrolü yetki mantığı testi (main.js'ten yardımcı blok çıkarılıp sahte Parse ile çalıştırılır)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../back4app/main.js', 'utf8');
const a = src.indexOf('// ---- Ebeveyn kontrolü'), b = src.indexOf('Parse.Cloud.define("requestParentVerification"');
assert(a > 0 && b > a, 'yardımcı blok bulunamadı');
const users = {};
function U(id, o) { const d = Object.assign({ email: id + '@x.com' }, o); return { id, get: k => d[k], set: (k, v) => { d[k] = v; }, unset: k => { delete d[k]; }, save: async () => { } }; }
const Parse = { Query: function () { let e; this.equalTo = (k, v) => { e = v; }; this.first = async () => Object.values(users).find(u => u.get('email') === e) || null; }, User: {} };
const fn = new Function('Parse', 'checkRateLimit', 'recordAttempt', 'sendNotificationToUser', 'require', 'global', src.slice(a, b) + '; return {_parentTarget, _parentHash, block: global.__aethrionParentBlock};');
const g = {}; const m = fn(Parse, async () => { }, async () => { }, async () => { }, require, g);
(async () => {
  const parent = U('p1', { email: 'veli@x.com' }), kid = U('k1', { email: 'cocuk@x.com', parent_mode: true, parent_email: 'veli@x.com' }), stranger = U('s1', { email: 'yabanci@x.com' }), victim = U('v1', { email: 'kurban@x.com', parent_mode: true, parent_email: 'baska@x.com' });
  [parent, kid, stranger, victim].forEach(u => { users[u.id] = u; });
  const t = await m._parentTarget({ user: parent }, { childEmail: 'COCUK@x.com' }); assert.strictEqual(t.child.id, 'k1'); console.log('ok bağlı ebeveyn çocuğu yönetebilir');
  await assert.rejects(m._parentTarget({ user: stranger }, { childEmail: 'cocuk@x.com' }), /yetkiniz yok/); console.log('ok yabancı reddedilir');
  await assert.rejects(m._parentTarget({ user: parent }, { childEmail: 'kurban@x.com' }), /yetkiniz yok/); console.log('ok başkasının çocuğu reddedilir');
  await assert.rejects(m._parentTarget({ user: stranger }, {}), /aktif değil/); console.log('ok ebeveyn modu kapalıyken kendi hesabı reddedilir');
  kid.set('parent_pin_hash', m._parentHash(kid, '1234'));
  await assert.rejects(m._parentTarget({ user: kid }, {}), /PIN/); await assert.rejects(m._parentTarget({ user: kid }, { pin: '0000' }), /PIN/);
  assert.strictEqual((await m._parentTarget({ user: kid }, { pin: '1234' })).self, true); console.log('ok PIN koruması');
  kid.set('is_suspended', true); kid.set('suspend_until', new Date(Date.now() + 3600000)); assert(/askıya/.test(await m.block(kid, 'chat')));
  kid.set('suspend_until', new Date(Date.now() - 1000)); assert.strictEqual(await m.block(kid, 'chat'), ''); assert.strictEqual(kid.get('is_suspended'), false);
  kid.set('parent_features', { chat: false }); assert(/kapatıldı/.test(await m.block(kid, 'chat'))); assert.strictEqual(await m.block(kid, 'game'), ''); console.log('ok askı ve özellik engeli');
  console.log('TÜM EBEVEYN TESTLERİ GEÇTİ');
})().catch(e => { console.error(e); process.exit(1); });
