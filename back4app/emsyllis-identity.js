/* EMSYLLIS ID destination auth adapter. Passwords are verified here only; never stored or logged. */
'use strict';
const crypto = require('crypto');
const ISSUER='https://emsyllis.tech', AUDIENCE='aethrion';
const decode=s=>Buffer.from(String(s).replace(/-/g,'+').replace(/_/g,'/'),'base64');
async function verify(token){
 if(typeof token!=='string'||token.length>8192)throw new Error('ASSERTION_INVALID');
 const p=token.split('.');if(p.length!==3)throw new Error('ASSERTION_INVALID');
 let h,c;try{h=JSON.parse(decode(p[0]).toString());c=JSON.parse(decode(p[1]).toString());}catch(_){throw new Error('ASSERTION_INVALID');}
 const key=String((await Parse.Config.get({ useMasterKey: true })).get('EMSYLLIS_ID_PUBLIC_KEY')||'').replace(/\\n/g,'\n').trim();
 if(!key.includes('BEGIN PUBLIC KEY'))throw new Error('EMSYLLIS_ID_PUBLIC_KEY_NOT_CONFIGURED');
 if(h.alg!=='RS256'||h.typ!=='JWT'||!crypto.verify('RSA-SHA256',Buffer.from(p[0]+'.'+p[1]),key,decode(p[2])))throw new Error('ASSERTION_SIGNATURE_INVALID');
 const now=Math.floor(Date.now()/1000);
 if(c.iss!==ISSUER||c.aud!==AUDIENCE||c.purpose!=='account-link'||typeof c.sub!=='string'||!/^[A-Za-z0-9_-]{6,128}$/.test(c.sub)||typeof c.jti!=='string'||!/^[A-Za-z0-9_-]{20,128}$/.test(c.jti)||!Number.isInteger(c.iat)||!Number.isInteger(c.exp)||c.iat>now+30||c.exp<=now||c.exp-c.iat>180)throw new Error('ASSERTION_CLAIMS_INVALID');
 return c;
}
function account(u){return {username:String(u.get('username')||'').slice(0,100),email:String(u.get('email')||'').slice(0,180),displayName:String(u.get('displayName')||u.get('name')||u.get('username')||'').slice(0,100),emailVerified:u.get('emailVerified')===true,createdAt:u.createdAt?u.createdAt.toISOString():null};}
async function linkFor(sub){const q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('emsyllisSubject',sub);q.equalTo('status','active');return q.first({useMasterKey:true});}
function escapeIdentityPattern(value){return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');}
async function findUser(email){
 const pattern='^'+escapeIdentityPattern(email)+'$';
 const byEmail=new Parse.Query(Parse.User);byEmail.matches('email',pattern,'i');
 let user=await byEmail.first({useMasterKey:true});
 if(!user){const byUsername=new Parse.Query(Parse.User);byUsername.matches('username',pattern,'i');user=await byUsername.first({useMasterKey:true});}
 return user;
}
async function throttle(r,email){
 const ip=String(r&&(r.ip||(r.headers&&(r.headers['x-forwarded-for']||r.headers['x-real-ip'])))||'unknown').split(',')[0].trim().slice(0,80);
 const key=crypto.createHash('sha256').update(AUDIENCE+'|'+email+'|'+ip).digest('hex');
 const q=new Parse.Query('EMSYLLISIdentityAttempt');q.equalTo('attemptKey',key);let row=await q.first({useMasterKey:true});const now=new Date();
 if(row&&row.get('windowEndsAt')&&row.get('windowEndsAt').getTime()>now.getTime()&&Number(row.get('attempts')||0)>=8)throw new Error('CREDENTIAL_CHECK_RATE_LIMITED');
 if(!row||!row.get('windowEndsAt')||row.get('windowEndsAt').getTime()<=now.getTime()){row=new Parse.Object('EMSYLLISIdentityAttempt');row.set('attemptKey',key);row.set('attempts',0);row.set('windowEndsAt',new Date(now.getTime()+900000));row.setACL(new Parse.ACL());}
 row.increment('attempts');await row.save(null,{useMasterKey:true});
}');}
async function findUser(email){
 const pattern='^'+escapeIdentityPattern(email)+'
Parse.Cloud.define('emsyllisVerifyAndLinkAccount',async r=>{
 const p=r&&r.params||{},c=await verify(p.assertion),email=String(p.email||'').trim().toLowerCase(),password=typeof p.password==='string'?p.password:'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!password||password.length>1024)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 await throttle(r,email);
 const existing=await linkFor(c.sub);
 const candidate=await findUser(email);
 if(existing){if(candidate&&existing.get('owner')&&existing.get('owner').id===candidate.id)return {linked:true,alreadyLinked:true,account:account(candidate)};throw new Error('EMSYLLIS_IDENTITY_ALREADY_LINKED');}
 if(!candidate)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 let auth=null;const loginNames=[String(candidate.get('username')||''),email].filter((v,i,a)=>v&&a.indexOf(v)===i);
 for(const loginName of loginNames){try{const verified=await Parse.User.logIn(loginName,password);if(verified&&verified.id===candidate.id){auth=verified;break;}}catch(_){/* Try the canonical email identifier as a compatibility fallback. */}}
 if(!auth)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 const oq=new Parse.Query('EMSYLLISIdentityLink');oq.equalTo('owner',candidate);const ownerLink=await oq.first({useMasterKey:true});
 if(ownerLink&&ownerLink.get('emsyllisSubject')!==c.sub)throw new Error('LOCAL_ACCOUNT_ALREADY_LINKED');
 const rq=new Parse.Query('EMSYLLISIdentityLink');rq.equalTo('assertionJti',c.jti);if(await rq.first({useMasterKey:true}))throw new Error('ASSERTION_REPLAYED');
 const row=ownerLink||new Parse.Object('EMSYLLISIdentityLink');row.set('owner',candidate);row.set('emsyllisSubject',c.sub);row.set('assertionJti',c.jti);row.set('issuer',ISSUER);row.set('linkedAt',new Date());row.set('status','active');
 const acl=new Parse.ACL();acl.setReadAccess(candidate,true);acl.setWriteAccess(candidate,false);row.setACL(acl);await row.save(null,{useMasterKey:true});
 return {linked:true,alreadyLinked:false,account:account(auth)};
});
Parse.Cloud.define('emsyllisGetIdentityForAssertion',async r=>{
 const c=await verify(r&&r.params&&r.params.assertion),row=await linkFor(c.sub);if(!row||!row.get('owner'))return {linked:false};
 const u=await new Parse.Query(Parse.User).get(row.get('owner').id,{useMasterKey:true});
 return {linked:true,linkedAt:row.get('linkedAt')?row.get('linkedAt').toISOString():null,account:account(u)};
});
Parse.Cloud.define('emsyllisUnlinkIdentityForAssertion',async r=>{
 const c=await verify(r&&r.params&&r.params.assertion),row=await linkFor(c.sub);if(row)await row.destroy({useMasterKey:true});return {unlinked:true};
});
// Legacy popup bridge retained for compatibility with already-open destination sessions.
function requireUser(r){if(!r||!r.user)throw new Error('AUTH_REQUIRED');return r.user;}
Parse.Cloud.define('emsyllisLinkLocalAccount',async r=>{
 const u=requireUser(r),c=await verify(r.params&&r.params.assertion),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('emsyllisSubject',c.sub);
 const old=await q.first({useMasterKey:true});if(old&&old.get('owner')&&old.get('owner').id!==u.id)throw new Error('EMSYLLIS_IDENTITY_ALREADY_LINKED');
 const oq=new Parse.Query('EMSYLLISIdentityLink');oq.equalTo('owner',u);const own=await oq.first({useMasterKey:true});
 if(own){if(own.get('emsyllisSubject')!==c.sub)throw new Error('LOCAL_ACCOUNT_ALREADY_LINKED');return {linked:true,alreadyLinked:true};}
 const row=new Parse.Object('EMSYLLISIdentityLink');row.set('owner',u);row.set('emsyllisSubject',c.sub);row.set('assertionJti',c.jti);row.set('issuer',ISSUER);row.set('linkedAt',new Date());row.set('status','active');
 const acl=new Parse.ACL();acl.setReadAccess(u,true);acl.setWriteAccess(u,false);row.setACL(acl);await row.save(null,{useMasterKey:true});return {linked:true};
});
Parse.Cloud.define('emsyllisGetLinkedIdentity',async r=>{const u=requireUser(r),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('owner',u);const row=await q.first({useMasterKey:true});return row&&row.get('status')==='active'?{linked:true,subject:row.get('emsyllisSubject'),linkedAt:row.get('linkedAt')||null}:{linked:false};});
Parse.Cloud.define('emsyllisUnlinkLocalAccount',async r=>{const u=requireUser(r),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('owner',u);const row=await q.first({useMasterKey:true});if(row)await row.destroy({useMasterKey:true});return {unlinked:true};});
;
 const byEmail=new Parse.Query(Parse.User);byEmail.matches('email',pattern,'i');
 let user=await byEmail.first({useMasterKey:true});
 if(!user){const byUsername=new Parse.Query(Parse.User);byUsername.matches('username',pattern,'i');user=await byUsername.first({useMasterKey:true});}
 return user;
}
Parse.Cloud.define('emsyllisVerifyAndLinkAccount',async r=>{
 const p=r&&r.params||{},c=await verify(p.assertion),email=String(p.email||'').trim().toLowerCase(),password=typeof p.password==='string'?p.password:'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!password||password.length>1024)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 await throttle(r,email);
 const existing=await linkFor(c.sub);
 const candidate=await findUser(email);
 if(existing){if(candidate&&existing.get('owner')&&existing.get('owner').id===candidate.id)return {linked:true,alreadyLinked:true,account:account(candidate)};throw new Error('EMSYLLIS_IDENTITY_ALREADY_LINKED');}
 if(!candidate)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 let auth=null;const loginNames=[String(candidate.get('username')||''),email].filter((v,i,a)=>v&&a.indexOf(v)===i);for(const loginName of loginNames){try{const verified=await Parse.User.logIn(loginName,password);if(verified&&verified.id===candidate.id){auth=verified;break;}}catch(_){/* Try the canonical email identifier as a compatibility fallback. */}}if(!auth)throw new Error('DESTINATION_CREDENTIALS_INVALID');
 
 const oq=new Parse.Query('EMSYLLISIdentityLink');oq.equalTo('owner',candidate);const ownerLink=await oq.first({useMasterKey:true});
 if(ownerLink&&ownerLink.get('emsyllisSubject')!==c.sub)throw new Error('LOCAL_ACCOUNT_ALREADY_LINKED');
 const rq=new Parse.Query('EMSYLLISIdentityLink');rq.equalTo('assertionJti',c.jti);if(await rq.first({useMasterKey:true}))throw new Error('ASSERTION_REPLAYED');
 const row=ownerLink||new Parse.Object('EMSYLLISIdentityLink');row.set('owner',candidate);row.set('emsyllisSubject',c.sub);row.set('assertionJti',c.jti);row.set('issuer',ISSUER);row.set('linkedAt',new Date());row.set('status','active');
 const acl=new Parse.ACL();acl.setReadAccess(candidate,true);acl.setWriteAccess(candidate,false);row.setACL(acl);await row.save(null,{useMasterKey:true});
 return {linked:true,alreadyLinked:false,account:account(auth)};
});
Parse.Cloud.define('emsyllisGetIdentityForAssertion',async r=>{
 const c=await verify(r&&r.params&&r.params.assertion),row=await linkFor(c.sub);if(!row||!row.get('owner'))return {linked:false};
 const u=await new Parse.Query(Parse.User).get(row.get('owner').id,{useMasterKey:true});
 return {linked:true,linkedAt:row.get('linkedAt')?row.get('linkedAt').toISOString():null,account:account(u)};
});
Parse.Cloud.define('emsyllisUnlinkIdentityForAssertion',async r=>{
 const c=await verify(r&&r.params&&r.params.assertion),row=await linkFor(c.sub);if(row)await row.destroy({useMasterKey:true});return {unlinked:true};
});
// Legacy popup bridge retained for compatibility with already-open destination sessions.
function requireUser(r){if(!r||!r.user)throw new Error('AUTH_REQUIRED');return r.user;}
Parse.Cloud.define('emsyllisLinkLocalAccount',async r=>{
 const u=requireUser(r),c=await verify(r.params&&r.params.assertion),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('emsyllisSubject',c.sub);
 const old=await q.first({useMasterKey:true});if(old&&old.get('owner')&&old.get('owner').id!==u.id)throw new Error('EMSYLLIS_IDENTITY_ALREADY_LINKED');
 const oq=new Parse.Query('EMSYLLISIdentityLink');oq.equalTo('owner',u);const own=await oq.first({useMasterKey:true});
 if(own){if(own.get('emsyllisSubject')!==c.sub)throw new Error('LOCAL_ACCOUNT_ALREADY_LINKED');return {linked:true,alreadyLinked:true};}
 const row=new Parse.Object('EMSYLLISIdentityLink');row.set('owner',u);row.set('emsyllisSubject',c.sub);row.set('assertionJti',c.jti);row.set('issuer',ISSUER);row.set('linkedAt',new Date());row.set('status','active');
 const acl=new Parse.ACL();acl.setReadAccess(u,true);acl.setWriteAccess(u,false);row.setACL(acl);await row.save(null,{useMasterKey:true});return {linked:true};
});
Parse.Cloud.define('emsyllisGetLinkedIdentity',async r=>{const u=requireUser(r),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('owner',u);const row=await q.first({useMasterKey:true});return row&&row.get('status')==='active'?{linked:true,subject:row.get('emsyllisSubject'),linkedAt:row.get('linkedAt')||null}:{linked:false};});
Parse.Cloud.define('emsyllisUnlinkLocalAccount',async r=>{const u=requireUser(r),q=new Parse.Query('EMSYLLISIdentityLink');q.equalTo('owner',u);const row=await q.first({useMasterKey:true});if(row)await row.destroy({useMasterKey:true});return {unlinked:true};});
