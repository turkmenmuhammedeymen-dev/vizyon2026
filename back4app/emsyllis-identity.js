/*
 * EMSYLLIS ID — destination-side account-link verifier.
 * This is a secure account-linking bridge, NOT a Parse SSO session adapter.
 * Configure EMSYLLIS_ID_PUBLIC_KEY in this Parse application's server environment.
 * Never put private keys, Master Keys or session tokens in this file.
 */
'use strict';
const emsyllisCrypto = require('crypto');
const EMSYLLIS_ISSUER = 'https://emsyllis.tech';
const EMSYLLIS_AUDIENCE = 'aethrion';
const emsyllisB64UrlDecode = value => Buffer.from(String(value).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const emsyllisPublicKey = () => {
  const value = String(process.env.EMSYLLIS_ID_PUBLIC_KEY || '').replace(/\\n/g, '\n').trim();
  if (!value || !value.includes('BEGIN PUBLIC KEY')) throw new Error('EMSYLLIS_ID_PUBLIC_KEY_NOT_CONFIGURED');
  return value;
};
function emsyllisVerifyAssertion(token) {
  if (typeof token !== 'string' || token.length > 8192) throw new Error('IDENTITY_ASSERTION_INVALID');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('IDENTITY_ASSERTION_INVALID');
  let header, payload;
  try {
    header = JSON.parse(emsyllisB64UrlDecode(parts[0]).toString('utf8'));
    payload = JSON.parse(emsyllisB64UrlDecode(parts[1]).toString('utf8'));
  } catch (_) { throw new Error('IDENTITY_ASSERTION_INVALID'); }
  if (!header || header.alg !== 'RS256' || header.typ !== 'JWT') throw new Error('IDENTITY_ASSERTION_ALGORITHM_INVALID');
  const input = parts[0] + '.' + parts[1];
  const valid = emsyllisCrypto.verify('RSA-SHA256', Buffer.from(input), emsyllisPublicKey(), emsyllisB64UrlDecode(parts[2]));
  if (!valid) throw new Error('IDENTITY_ASSERTION_SIGNATURE_INVALID');
  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== EMSYLLIS_ISSUER || payload.aud !== EMSYLLIS_AUDIENCE ||
      payload.purpose !== 'account-link' || typeof payload.sub !== 'string' ||
      !/^[A-Za-z0-9_-]{6,128}$/.test(payload.sub) ||
      typeof payload.jti !== 'string' || !/^[A-Za-z0-9_-]{20,128}$/.test(payload.jti) ||
      !Number.isInteger(payload.iat) || !Number.isInteger(payload.exp) ||
      payload.iat > now + 30 || payload.exp <= now || payload.exp - payload.iat > 180) {
    throw new Error('IDENTITY_ASSERTION_CLAIMS_INVALID');
  }
  return payload;
}
function emsyllisRequireLocalUser(request) {
  if (!request || !request.user) throw new Error('AUTH_REQUIRED');
  return request.user;
}
Parse.Cloud.define('emsyllisLinkLocalAccount', async request => {
  const user = emsyllisRequireLocalUser(request);
  const payload = emsyllisVerifyAssertion(request.params && request.params.assertion);
  const Link = Parse.Object.extend('EMSYLLISIdentityLink');
  const bySubject = new Parse.Query(Link);
  bySubject.equalTo('emsyllisSubject', payload.sub);
  const subjectLink = await bySubject.first({ useMasterKey: true });
  if (subjectLink && subjectLink.get('owner') && subjectLink.get('owner').id !== user.id) {
    throw new Error('EMSYLLIS_IDENTITY_ALREADY_LINKED');
  }
  const byOwner = new Parse.Query(Link);
  byOwner.equalTo('owner', user);
  const ownerLink = await byOwner.first({ useMasterKey: true });
  if (ownerLink) {
    if (ownerLink.get('emsyllisSubject') !== payload.sub) throw new Error('LOCAL_ACCOUNT_ALREADY_LINKED');
    return { linked: true, alreadyLinked: true, subject: payload.sub };
  }
  const replay = new Parse.Query(Link);
  replay.equalTo('assertionJti', payload.jti);
  if (await replay.first({ useMasterKey: true })) throw new Error('IDENTITY_ASSERTION_REPLAYED');
  const link = new Link();
  link.set('owner', user);
  link.set('emsyllisSubject', payload.sub);
  link.set('assertionJti', payload.jti);
  link.set('issuer', EMSYLLIS_ISSUER);
  link.set('linkedAt', new Date());
  link.set('status', 'active');
  const acl = new Parse.ACL();
  acl.setReadAccess(user, true);
  acl.setWriteAccess(user, false);
  link.setACL(acl);
  await link.save(null, { useMasterKey: true });
  return { linked: true, subject: payload.sub };
});
Parse.Cloud.define('emsyllisGetLinkedIdentity', async request => {
  const user = emsyllisRequireLocalUser(request);
  const q = new Parse.Query('EMSYLLISIdentityLink');
  q.equalTo('owner', user);
  const link = await q.first({ useMasterKey: true });
  if (!link || link.get('status') !== 'active') return { linked: false };
  return { linked: true, subject: link.get('emsyllisSubject'), linkedAt: link.get('linkedAt') || null };
});
Parse.Cloud.define('emsyllisUnlinkLocalAccount', async request => {
  const user = emsyllisRequireLocalUser(request);
  const q = new Parse.Query('EMSYLLISIdentityLink');
  q.equalTo('owner', user);
  const link = await q.first({ useMasterKey: true });
  if (link) await link.destroy({ useMasterKey: true });
  return { unlinked: true };
});
