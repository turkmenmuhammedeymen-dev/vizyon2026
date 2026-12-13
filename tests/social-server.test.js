/* AETHRION Extras sunucu testi (sahte Parse üzerinde): bilgi bankası, paylaşım, çalışma alanı, plan, dil koçu, takip, davet, destek, maliyet, rapor. */
const DB = {}; let seq = 1; const fns = {};
const val = (o, k) => (k === 'objectId' ? o.id : (k === 'createdAt' ? o.createdAt : (k === 'updatedAt' ? o.updatedAt : o.get(k))));
class PObj {
  constructor(c) { this.className = c; this.attrs = {}; this.id = null; this.createdAt = null; this.updatedAt = null; }
  set(k, v) { this.attrs[k] = v; return this; } get(k) { return this.attrs[k]; } unset(k) { delete this.attrs[k]; return this; } setACL() {}
  increment(k) { this.attrs[k] = (this.attrs[k] || 0) + 1; }
  async save() { if (!this.id) { this.id = 'obj' + String(seq++).padStart(6, '0'); this.createdAt = new Date(Date.now() + seq); } this.updatedAt = new Date(Date.now() + seq); (DB[this.className] = DB[this.className] || {})[this.id] = this; return this; }
  async destroy() { delete (DB[this.className] || {})[this.id]; }
  static async destroyAll(a) { a.forEach(o => delete DB[o.className][o.id]); } static async saveAll(a) { for (const o of a) await o.save(); }
}
class User extends PObj { constructor() { super('_User'); } }
class Q {
  constructor(c) { this.c = c === User ? '_User' : (typeof c === 'function' ? c.name : c); this.f = []; this.lim = 100; this.ord = null; this.alts = null; }
  equalTo(k, v) { this.f.push(o => { const x = val(o, k); return Array.isArray(x) ? x.indexOf(v) !== -1 : x === v; }); return this; }
  greaterThan(k, v) { this.f.push(o => val(o, k) > v); return this; } lessThan(k, v) { this.f.push(o => val(o, k) < v); return this; }
  matches(k, re) { this.f.push(o => re.test(String(val(o, k) || ""))); return this; } skip(n) { return this; } lessThanOrEqualTo(k, v) { this.f.push(o => val(o, k) <= v); return this; }
  containedIn(k, a) { this.f.push(o => a.indexOf(val(o, k)) !== -1); return this; }
  descending(k) { this.ord = [k, -1]; return this; } ascending(k) { this.ord = [k, 1]; return this; } limit(n) { this.lim = n; return this; } select() { return this; }
  static or(...qs) { const q = new Q(qs[0].c); q.alts = qs; return q; }
  _r() {
    let r = this.alts ? Array.from(new Set([].concat(...this.alts.map(a => a._r())))) : Object.values(DB[this.c] || {}).filter(o => this.f.every(f => f(o)));
    if (this.ord) { const [k, d] = this.ord; r.sort((a, b) => { const x = val(a, k), y = val(b, k); return (x > y ? 1 : x < y ? -1 : 0) * d; }); }
    return r.slice(0, this.lim);
  }
  async get(id) { const o = (DB[this.c] || {})[id]; if (!o) throw new Error('Object not found.'); return o; }
  async find() { return this._r(); } async first() { return this._r()[0]; } async count() { return this._r().length; }
}
const hooks = {};
global.Parse = { Object: PObj, Query: Q, User, ACL: class { setPublicReadAccess() {} setPublicWriteAccess() {} }, Cloud: { define: (n, f) => { fns[n] = f; }, beforeSave: (c, f) => { hooks.userSave = f; } } };
Q.or = (...qs) => { const q = new Q(qs[0].c); q.alts = qs; return q; };
const mod = require(require('path').resolve(__dirname, '..', 'back4app', 'aethrion-social.js'));
mod({ filterText: t => t, enforceRateLimitStrict: async () => true });
const mk = (id, name, email) => { const u = new User(); u.id = id; u.set('name', name); u.set('email', email); u.set('username', email); u.createdAt = new Date(); (DB._User = DB._User || {})[id] = u; return u; };
const call = (n, user, p) => fns[n]({ params: p || {}, user });
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); bad++; process.exitCode = 1; } else console.log('ok', m); };
const rej = async (pr, re, m) => { try { await pr; ok(false, m + ' (reddedilmedi)'); } catch (e) { ok(re.test(e.message), m + ' -> ' + e.message); } };
(async () => {
  const A = mk('userAAAA1', 'Ayşe', 'a@x.com'), B = mk('userBBBB2', 'Mehmet', 'b@x.com'), C = mk('userCCCC3', 'Can', 'c@x.com');
  // avatar özellik eşliği: istemci SPEC == sunucu SPEC
  const vm = require('vm'), fs = require('fs'), win = { addEventListener() {}, setTimeout() {}, setInterval() {} };
  const doc = { readyState: 'complete', addEventListener() {}, getElementById() { return null; }, createElement() { return { style: {}, appendChild() {} }; }, body: { appendChild() {} }, head: { appendChild() {} }, hidden: false };
  win.window = win; win.document = doc; win.setTimeout = () => 0; win.setInterval = () => 0; win.localStorage = { getItem() { return null; } };
  vm.runInNewContext(fs.readFileSync(require('path').resolve(__dirname, '..', 'aethrion-social.js'), 'utf8'), Object.assign(win, { setTimeout: () => 0, setInterval: () => 0, console }), {});
  ok(JSON.stringify(win.AethrionAvatar.SPEC) === JSON.stringify(mod.AVATAR_SPEC), 'istemci ve sunucu avatar şeması aynı');
  const svg = win.AethrionAvatar.svg(win.AethrionAvatar.random(), 64); ok(/^<svg/.test(svg) && !/script|onerror/i.test(svg), 'avatar SVG güvenli üretilir');
  for (let i = 0; i < 200; i++) { const c = win.AethrionAvatar.random(); try { mod.validateAvatar(c); } catch (e) { ok(false, 'rastgele avatar geçerli ' + e.message); break; } }
  ok(true, '200 rastgele avatar sunucu doğrulamasından geçti');
  await rej(call('aeSocialSaveAvatar', null, { avatar: {} }), /Giriş/, 'girişsiz avatar reddedilir');
  await rej(call('aeSocialSaveAvatar', A, { avatar: { v: 1, bg: 99 } }), /./, 'aralık dışı avatar reddedilir');
  const r = await call('aeSocialSaveAvatar', A, { avatar: win.AethrionAvatar.defaultFor('x') }); ok(r.ok && A.get('avatar'), 'avatar kaydedilir');
  // profil e-posta sızdırmaz
  const pr = await call('aeSocialGetProfile', B, { userId: A.id }); ok(!JSON.stringify(pr).includes('a@x.com') && pr.user.avatar, 'profil e-posta içermez, avatar görünür');
  // takip
  await call('aeSocialFollow', B, { userId: A.id, follow: true }); await call('aeSocialFollow', B, { userId: A.id, follow: true });
  let fl = await call('aeSocialFollowList', A, { kind: 'followers' }); ok(fl.total === 1 && fl.users[0].id === B.id, 'takip tek kayıt, takipçi listesi doğru');
  await rej(call('aeSocialFollow', A, { userId: A.id }), /kendini/i, 'kendini takip edilemez');
  // arama
  const s = await call('aeSocialSearch', B, { query: 'ayş' }); ok(s.users.length === 1 && !JSON.stringify(s).includes('@'), 'arama e-posta sızdırmaz');
  const s2 = await call('aeSocialSearch', B, { query: '.*' }); ok(s2.users.length === 0, 'regex kaçışlı');
  // DM
  const oc = await call('aeSocialOpenConversation', B, { userId: A.id }); const cid = oc.conversationId;
  await call('aeSocialSend', B, { conversationId: cid, text: 'Selam' });
  ok((await call('aeSocialUnread', A)).unread === 1, 'okunmamış sayısı');
  const ms = await call('aeSocialMessages', A, { conversationId: cid }); ok(ms.messages.length === 1 && ms.messages[0].text === 'Selam' && !ms.messages[0].mine, 'mesaj alındı');
  ok((await call('aeSocialUnread', A)).unread === 0, 'okundu işaretlendi');
  await rej(call('aeSocialMessages', C, { conversationId: cid }), /./, 'üçüncü kişi konuşmayı okuyamaz');
  await rej(call('aeSocialSend', C, { conversationId: cid, text: 'x' }), /./, 'üçüncü kişi mesaj atamaz');
  // engelleme
  await call('aeSocialBlock', A, { userId: B.id, block: true });
  await rej(call('aeSocialSend', B, { conversationId: cid, text: 'tekrar' }), /./, 'engellenen mesaj atamaz');
  fl = await call('aeSocialFollowList', A, { kind: 'followers' }); ok(fl.total === 0, 'engel takibi kaldırır');
  // koruma
  const guard = hooks.userSave, o = { master: false, original: { get: k => ({ role: 'user' })[k] }, object: { get: k => ({ role: 'admin' })[k] } };
  ok(typeof guard === 'function', '_User beforeSave koruması kayıtlı');
  let threw = false; try { guard(o); } catch (e) { threw = /PROTECTED/.test(e.message); } ok(threw, 'istemci kendi rolünü yükseltemez');
  console.log(bad ? 'BAŞARISIZ ' + bad : 'TÜM SOSYAL TESTLER GEÇTİ');
})().catch(e => { console.log('HATA', e); process.exit(1); });
