/*
 * AETHRION Sosyal (Aralık 2026): avatar, profil, takip, engelleme, şikayet ve özel mesajlaşma (DM).
 * Güvenlik kuralları:
 *  - Yanıtlarda e-posta, kullanıcı adı (e-posta olabilir), oturum veya gizli alan ASLA dönmez; kişiler yalnızca id + görünen ad + avatar ile tanıtılır.
 *  - Tüm nesneler özel ACL ile saklanır; erişim yalnızca bu bulut işlevleri üzerindendir. Kullanıcı arama düzenli ifadeyi kaçırır (ReDoS/enjeksiyon yok).
 *  - Mesaj gönderme/okuma yalnızca konuşmanın katılımcılarına açıktır; engelleme iki yönlüdür; hız sınırı sunucuda uygulanır.
 *  - Avatar yalnızca beyaz listeli tamsayı seçeneklerden oluşur (rastgele HTML/URL kabul edilmez).
 * Eski `Conversation`/`Message` kayıtlarıyla uyumludur (user_emails + from_email/to_email); yeni alanlar user_ids/from_id/to_id eklenir.
 * main.js içinde aethrion-extras.js sonrasında require edilir.
 */
'use strict';

const M = { useMasterKey: true };
// Avatar seçenekleri: istemci (aethrion-social.js) ile birebir aynı sınırlar. Test iki tarafı karşılaştırır.
const AVATAR_SPEC = { bg: 8, skin: 6, face: 3, hairStyle: 9, hairColor: 8, eyes: 6, brows: 4, mouth: 6, beard: 4, outfit: 5, outfitColor: 8, accessory: 6, blush: 2 };

function validateAvatar(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw new Error('Geçersiz avatar.');
  const out = { v: 1 };
  for (const k of Object.keys(AVATAR_SPEC)) {
    const n = a[k];
    if (!Number.isInteger(n) || n < 0 || n >= AVATAR_SPEC[k]) throw new Error('Geçersiz avatar seçeneği: ' + k);
    out[k] = n;
  }
  return out;
}
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, n);
const ID_RE = /^[A-Za-z0-9]{6,32}$/;

module.exports = function installAethrionSocial(S) {
  S = S || {};
  const filterText = S.filterText || (t => t);
  const enforce = S.enforceRateLimitStrict || (async () => true);
  const rlKey = S.rateLimitKey || ((scope, id) => scope + ':' + id);
  async function rl(user, name, max, windowMs) { await enforce(rlKey('aesoc-' + name, user.id), max, windowMs || 60000); }
  function need(request) {
    const u = request.user; if (!u) throw new Error('Giriş yapmalısınız!');
    if (u.get('isBanned') === true) throw new Error('Hesabınız askıya alınmış.');
    return u;
  }
  function privateACL() { const a = new Parse.ACL(); a.setPublicReadAccess(false); a.setPublicWriteAccess(false); return a; }
  function mk(cls, fields) { const o = new Parse.Object(cls); Object.keys(fields).forEach(k => o.set(k, fields[k])); o.setACL(privateACL()); return o; }
  const idOf = v => { if (typeof v !== 'string' || !ID_RE.test(v)) throw new Error('Geçersiz kullanıcı.'); return v; };

  async function getUser(id) {
    const q = new Parse.Query(Parse.User); q.equalTo('objectId', idOf(id));
    const u = await q.first(M); if (!u) throw new Error('Kullanıcı bulunamadı!'); return u;
  }
  function displayName(u) { return clip(u.get('name') || u.get('displayName') || ('Kullanıcı ' + String(u.id).slice(-4)), 60); }
  function brief(u) {
    return { id: u.id, name: displayName(u), avatar: u.get('avatar') && typeof u.get('avatar') === 'object' ? u.get('avatar') : null, level: clip(u.get('level') || 'Çaylak', 30) };
  }
  async function briefsByIds(ids) {
    const uniq = Array.from(new Set(ids.filter(Boolean))); if (!uniq.length) return {};
    const q = new Parse.Query(Parse.User); q.containedIn('objectId', uniq); q.limit(uniq.length);
    const out = {}; (await q.find(M)).forEach(u => { out[u.id] = brief(u); }); return out;
  }
  const pairExists = async (cls, fromId, toId) => { const q = new Parse.Query(cls); q.equalTo('fromId', fromId); q.equalTo('toId', toId); return q.first(M); };
  async function isBlocked(a, b) { return !!(await pairExists('AeBlock', a, b)) || !!(await pairExists('AeBlock', b, a)); }

  /* Eski sistemdeki (kullanıcı üzerindeki dizi) takip kayıtlarını bir kez yeni modele taşır. */
  async function migrateLegacy(u) {
    if (u.get('aeSocialMigrated') === true) return;
    const add = async (fromId, toId) => { if (fromId && toId && fromId !== toId && ID_RE.test(fromId) && ID_RE.test(toId) && !(await pairExists('AeFollow', fromId, toId))) await mk('AeFollow', { fromId, toId }).save(null, M); };
    const ref = x => (x && (x.id || x.objectId)) || null;
    for (const t of (u.get('following') || []).slice(0, 500)) await add(u.id, ref(t));
    for (const f of (u.get('followers') || []).slice(0, 500)) await add(ref(f), u.id);
    u.set('aeSocialMigrated', true); await u.save(null, M);
  }
  async function counts(id) {
    const f = new Parse.Query('AeFollow'); f.equalTo('toId', id);
    const g = new Parse.Query('AeFollow'); g.equalTo('fromId', id);
    return { followers: await f.count(M), following: await g.count(M) };
  }
  function notifyQuiet(target, message, type) {
    return mk('Notification', { user: target, message: clip(message, 200), is_read: false, type: type || 'social' }).save(null, M).catch(() => {});
  }

  /* ------------------------------------------------------------------ avatar */
  Parse.Cloud.define('aeSocialSaveAvatar', async request => {
    const u = need(request); await rl(u, 'avatar', 20, 60000);
    const av = validateAvatar(request.params && request.params.avatar);
    u.set('avatar', av); await u.save(null, M);
    return { ok: true, avatar: av };
  });

  /* ------------------------------------------------------------------ profil */
  Parse.Cloud.define('aeSocialGetProfile', async request => {
    const me = need(request); await rl(me, 'profile', 120, 60000);
    const id = request.params && request.params.userId ? idOf(request.params.userId) : me.id;
    const u = id === me.id ? me : await getUser(id);
    await migrateLegacy(me); if (u.id !== me.id) await migrateLegacy(u);
    const c = await counts(u.id), self = u.id === me.id;
    let isFollowing = false, followsYou = false, blockedByMe = false, blockedMe = false;
    if (!self) {
      isFollowing = !!(await pairExists('AeFollow', me.id, u.id)); followsYou = !!(await pairExists('AeFollow', u.id, me.id));
      blockedByMe = !!(await pairExists('AeBlock', me.id, u.id)); blockedMe = !!(await pairExists('AeBlock', u.id, me.id));
    }
    return {
      user: Object.assign(brief(u), { bio: clip(u.get('bio') || '', 280), points: Number(u.get('points')) || 0, badges: (Array.isArray(u.get('badges')) ? u.get('badges') : []).map(b => clip(b, 30)).slice(0, 12), joinedAt: u.createdAt ? u.createdAt.toISOString() : null, isSelf: self }),
      counts: c, isFollowing, followsYou, blockedByMe, blockedMe, canMessage: !self && !blockedByMe && !blockedMe
    };
  });
  Parse.Cloud.define('aeSocialUpdateProfile', async request => {
    const u = need(request); await rl(u, 'profile-edit', 15, 60000);
    const p = request.params || {};
    if (p.bio !== undefined) u.set('bio', clip(filterText(String(p.bio)), 280));
    if (p.name !== undefined) { const n = clip(filterText(String(p.name)).trim(), 40); if (n.length < 2) throw new Error('Ad en az 2 karakter olmalı.'); u.set('name', n); }
    await u.save(null, M);
    return { ok: true, user: brief(u), bio: clip(u.get('bio') || '', 280) };
  });

  /* ------------------------------------------------------------------ takip */
  Parse.Cloud.define('aeSocialFollow', async request => {
    const me = need(request); await rl(me, 'follow', 40, 60000);
    const target = await getUser(request.params && request.params.userId), want = request.params.follow !== false;
    if (target.id === me.id) throw new Error('Kendini takip edemezsin.');
    if (await isBlocked(me.id, target.id)) throw new Error('Bu kullanıcıyla etkileşim kurulamıyor.');
    const existing = await pairExists('AeFollow', me.id, target.id);
    if (want && !existing) {
      await mk('AeFollow', { fromId: me.id, toId: target.id }).save(null, M);
      await notifyQuiet(target, displayName(me) + ' seni takip etmeye başladı.', 'follow');
    } else if (!want && existing) await existing.destroy(M);
    return { ok: true, isFollowing: want, counts: await counts(target.id) };
  });
  Parse.Cloud.define('aeSocialFollowList', async request => {
    const me = need(request); await rl(me, 'followlist', 60, 60000);
    const id = request.params && request.params.userId ? idOf(request.params.userId) : me.id, kind = request.params && request.params.kind === 'following' ? 'following' : 'followers';
    await migrateLegacy(me);
    const q = new Parse.Query('AeFollow'); q.equalTo(kind === 'followers' ? 'toId' : 'fromId', id); q.descending('createdAt');
    q.limit(Math.min(Math.max(Number(request.params.limit) || 50, 1), 100)); q.skip(Math.max(Number(request.params.skip) || 0, 0));
    const rows = await q.find(M), ids = rows.map(r => r.get(kind === 'followers' ? 'fromId' : 'toId')), by = await briefsByIds(ids);
    const mine = new Set(); if (ids.length) { const mq = new Parse.Query('AeFollow'); mq.equalTo('fromId', me.id); mq.containedIn('toId', ids); mq.limit(ids.length); (await mq.find(M)).forEach(r => mine.add(r.get('toId'))); }
    const bq = new Parse.Query('AeBlock'); bq.equalTo('fromId', me.id); const blockedIds = new Set((await bq.find(M)).map(r => r.get('toId')));
    return { users: ids.filter(i => by[i] && !blockedIds.has(i)).map(i => Object.assign({}, by[i], { isFollowing: mine.has(i), isSelf: i === me.id })), total: (await counts(id))[kind] };
  });

  /* ------------------------------------------------------------------ arama / engelleme / şikayet */
  Parse.Cloud.define('aeSocialSearch', async request => {
    const me = need(request); await rl(me, 'search', 40, 60000);
    const term = clip(request.params && request.params.query, 40).trim(); if (term.length < 2) return { users: [] };
    const re = new RegExp(escRe(term), 'i');
    const q1 = new Parse.Query(Parse.User); q1.matches('name', re);
    const q2 = new Parse.Query(Parse.User); q2.matches('displayName', re);
    const q = Parse.Query.or(q1, q2); q.limit(20);
    const rows = (await q.find(M)).filter(u => u.id !== me.id && u.get('isBanned') !== true);
    const bq = new Parse.Query('AeBlock'); bq.containedIn('fromId', [me.id].concat(rows.map(r => r.id))); bq.limit(200);
    const hidden = new Set(); (await bq.find(M)).forEach(b => { if (b.get('fromId') === me.id) hidden.add(b.get('toId')); else if (b.get('toId') === me.id) hidden.add(b.get('fromId')); });
    const ids = rows.filter(u => !hidden.has(u.id)).map(u => u.id), mine = new Set();
    if (ids.length) { const mq = new Parse.Query('AeFollow'); mq.equalTo('fromId', me.id); mq.containedIn('toId', ids); mq.limit(ids.length); (await mq.find(M)).forEach(r => mine.add(r.get('toId'))); }
    return { users: rows.filter(u => !hidden.has(u.id)).map(u => Object.assign(brief(u), { isFollowing: mine.has(u.id) })) };
  });
  Parse.Cloud.define('aeSocialBlock', async request => {
    const me = need(request); await rl(me, 'block', 30, 60000);
    const target = await getUser(request.params && request.params.userId), want = request.params.block !== false;
    if (target.id === me.id) throw new Error('Kendini engelleyemezsin.');
    const existing = await pairExists('AeBlock', me.id, target.id);
    if (want && !existing) {
      await mk('AeBlock', { fromId: me.id, toId: target.id }).save(null, M);
      for (const [a, b] of [[me.id, target.id], [target.id, me.id]]) { const f = await pairExists('AeFollow', a, b); if (f) await f.destroy(M); }
    } else if (!want && existing) await existing.destroy(M);
    return { ok: true, blocked: want };
  });
  Parse.Cloud.define('aeSocialReport', async request => {
    const me = need(request); await rl(me, 'report', 6, 3600000);
    const target = await getUser(request.params && request.params.userId); if (target.id === me.id) throw new Error('Kendini şikayet edemezsin.');
    const reason = clip(request.params.reason, 400).trim(); if (reason.length < 5) throw new Error('Lütfen sebebi kısaca yaz.');
    await mk('AeReport', { reporterId: me.id, targetId: target.id, reason, conversationId: clip(request.params.conversationId, 40), status: 'open' }).save(null, M);
    return { ok: true };
  });

  /* ------------------------------------------------------------------ DM */
  async function participants(conv) {
    let ids = conv.get('user_ids');
    if (Array.isArray(ids) && ids.length) return ids;
    const emails = conv.get('user_emails') || []; if (!emails.length) return [];
    const q = new Parse.Query(Parse.User); q.containedIn('email', emails); q.limit(emails.length);
    ids = (await q.find(M)).map(u => u.id);
    if (ids.length === emails.length) { conv.set('user_ids', ids); await conv.save(null, M); }
    return ids;
  }
  async function convFor(me, conversationId) {
    if (typeof conversationId !== 'string' || !ID_RE.test(conversationId)) throw new Error('Konuşma bulunamadı!');
    const q = new Parse.Query('Conversation'); q.equalTo('objectId', conversationId);
    const conv = await q.first(M); if (!conv) throw new Error('Konuşma bulunamadı!');
    const ids = await participants(conv);
    if (ids.indexOf(me.id) === -1 && (conv.get('user_emails') || []).indexOf(me.get('email')) === -1) throw new Error('Bu konuşmaya yetkiniz yok!');
    const other = ids.find(i => i !== me.id) || null;
    return { conv, other };
  }
  Parse.Cloud.define('aeSocialOpenConversation', async request => {
    const me = need(request); await rl(me, 'openconv', 30, 60000);
    const target = await getUser(request.params && request.params.userId);
    if (target.id === me.id) throw new Error('Kendine mesaj gönderemezsin.');
    if (await isBlocked(me.id, target.id)) throw new Error('Bu kullanıcıya mesaj gönderilemiyor.');
    const q = new Parse.Query('Conversation'); q.equalTo('user_ids', me.id);
    const mine = await q.find(M); let found = mine.find(c => (c.get('user_ids') || []).indexOf(target.id) !== -1);
    if (!found) {
      const q2 = new Parse.Query('Conversation'); q2.equalTo('user_emails', me.get('email'));
      found = (await q2.find(M)).find(c => (c.get('user_emails') || []).indexOf(target.get('email')) !== -1);
      if (found && !(found.get('user_ids') || []).length) { found.set('user_ids', [me.id, target.id]); await found.save(null, M); }
    }
    if (!found) {
      found = mk('Conversation', { user_ids: [me.id, target.id], user_emails: [me.get('email'), target.get('email')], lastMessage: '', lastMessageTime: new Date() });
      await found.save(null, M);
    }
    return { ok: true, conversationId: found.id, user: brief(target) };
  });
  async function unreadMap(me) {
    const q = new Parse.Query('Message'); q.equalTo('to_email', me.get('email')); q.equalTo('is_read', false); q.limit(1000);
    const map = {}; (await q.find(M)).forEach(m => { const c = m.get('conversationId'); map[c] = (map[c] || 0) + 1; }); return map;
  }
  Parse.Cloud.define('aeSocialConversations', async request => {
    const me = need(request); await rl(me, 'convlist', 120, 60000);
    const a = new Parse.Query('Conversation'); a.equalTo('user_ids', me.id);
    const b = new Parse.Query('Conversation'); b.equalTo('user_emails', me.get('email'));
    const q = Parse.Query.or(a, b); q.descending('lastMessageTime'); q.limit(60);
    const convs = await q.find(M), unread = await unreadMap(me);
    const rows = []; for (const c of convs) { const ids = await participants(c); const other = ids.find(i => i !== me.id); if (other) rows.push({ c, other }); }
    const by = await briefsByIds(rows.map(r => r.other));
    const bq = new Parse.Query('AeBlock'); bq.equalTo('fromId', me.id); const blockedIds = new Set((await bq.find(M)).map(r => r.get('toId')));
    const list = rows.filter(r => by[r.other]).map(r => ({ id: r.c.id, user: by[r.other], lastMessage: clip(r.c.get('lastMessage') || '', 120), lastMessageTime: r.c.get('lastMessageTime') || null, unread: unread[r.c.id] || 0, blocked: blockedIds.has(r.other) }));
    return { conversations: list, unreadTotal: list.reduce((s, x) => s + x.unread, 0) };
  });
  Parse.Cloud.define('aeSocialUnread', async request => {
    const me = need(request); await rl(me, 'unread', 240, 60000);
    const m = await unreadMap(me); return { unread: Object.keys(m).reduce((s, k) => s + m[k], 0) };
  });
  Parse.Cloud.define('aeSocialMessages', async request => {
    const me = need(request); await rl(me, 'messages', 240, 60000);
    const { conv, other } = await convFor(me, request.params && request.params.conversationId);
    const q = new Parse.Query('Message'); q.equalTo('conversationId', conv.id); q.descending('createdAt'); q.limit(Math.min(Math.max(Number(request.params.limit) || 80, 1), 200));
    const rows = (await q.find(M)).reverse(), toRead = rows.filter(m => m.get('to_email') === me.get('email') && !m.get('is_read'));
    for (const m of toRead) { m.set('is_read', true); await m.save(null, M); }
    let otherBrief = null, blockedByMe = false, blockedMe = false;
    if (other) { otherBrief = (await briefsByIds([other]))[other] || null; blockedByMe = !!(await pairExists('AeBlock', me.id, other)); blockedMe = !!(await pairExists('AeBlock', other, me.id)); }
    return {
      conversationId: conv.id, user: otherBrief, blockedByMe, blockedMe,
      messages: rows.map(m => ({ id: m.id, mine: m.get('from_email') === me.get('email'), text: m.get('deleted') === true ? '' : clip(m.get('text') || '', 2000), deleted: m.get('deleted') === true, read: m.get('is_read') === true, createdAt: m.createdAt ? m.createdAt.toISOString() : null }))
    };
  });
  Parse.Cloud.define('aeSocialSend', async request => {
    const me = need(request); await rl(me, 'send', 25, 60000);
    const { conv, other } = await convFor(me, request.params && request.params.conversationId);
    if (!other) throw new Error('Konuşma karşı tarafı bulunamadı.');
    if (await isBlocked(me.id, other)) throw new Error('Bu kullanıcıya mesaj gönderilemiyor.');
    const text = clip(filterText(String(request.params.text == null ? '' : request.params.text)), 2000).trim();
    if (!text) throw new Error('Mesaj boş olamaz.');
    const target = await getUser(other);
    const before = new Parse.Query('Message'); before.equalTo('conversationId', conv.id); before.equalTo('to_email', target.get('email')); before.equalTo('is_read', false);
    const hadUnread = (await before.count(M)) > 0;
    const msg = mk('Message', { from_email: me.get('email'), to_email: target.get('email'), from_id: me.id, to_id: target.id, conversationId: conv.id, text, is_read: false });
    await msg.save(null, M);
    conv.set('lastMessage', text.slice(0, 120)); conv.set('lastMessageTime', new Date()); await conv.save(null, M);
    if (!hadUnread) await notifyQuiet(target, '📩 ' + displayName(me) + ' sana mesaj gönderdi.', 'message');
    return { ok: true, message: { id: msg.id, mine: true, text, read: false, createdAt: msg.createdAt ? msg.createdAt.toISOString() : new Date().toISOString() } };
  });
  Parse.Cloud.define('aeSocialDeleteMessage', async request => {
    const me = need(request); await rl(me, 'delmsg', 30, 60000);
    const id = request.params && request.params.messageId; if (typeof id !== 'string' || !ID_RE.test(id)) throw new Error('Mesaj bulunamadı.');
    const q = new Parse.Query('Message'); q.equalTo('objectId', id); const m = await q.first(M);
    if (!m || m.get('from_email') !== me.get('email')) throw new Error('Mesaj bulunamadı.');
    m.set('deleted', true); m.set('text', ''); await m.save(null, M); return { ok: true };
  });

  /* Tarayıcıdan yazılamayan hesap alanları (yetki/paket/askı/avatar/takip listesi). Yeni kayıtta yalnızca varsayılan değerler kabul edilir. */
  const NEW_DEFAULTS = { role: ['member', 'user'], plan: ['free'], isVerified: [false], isBanned: [false], isFounder: [false] };
  const PROTECTED = ['role', 'plan', 'isVerified', 'isBanned', 'isFounder', 'avatar', 'followers', 'following', 'aeSocialMigrated'];
  Parse.Cloud.beforeSave(Parse.User, request => {
    if (request.master) return;
    const o = request.object, orig = request.original;
    for (const k of PROTECTED) {
      const v = o.get(k);
      if (!orig) {
        if (v === undefined) continue;
        if (!(NEW_DEFAULTS[k] || []).includes(v)) throw new Error('PROTECTED_FIELD_' + k);
      } else if (JSON.stringify(v) !== JSON.stringify(orig.get(k))) throw new Error('PROTECTED_FIELD_' + k);
    }
  });

  return { AVATAR_SPEC, validateAvatar };
};
module.exports.AVATAR_SPEC = AVATAR_SPEC;
module.exports.validateAvatar = validateAvatar;
