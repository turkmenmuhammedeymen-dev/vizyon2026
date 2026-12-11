// Mail akışları: şifre sıfırlama kodu (Cloud Code) + Apps Script geçidi (Code.gs) — sahte Parse/MailApp ile.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../back4app/main.js', 'utf8');
const a = src.indexOf('Parse.Cloud.define("sendVerificationCode"'), b = src.indexOf('// ========== HEDİYE VE ROL TEKLİFLERİ');
assert(a > 0 && b > a, 'sıfırlama bloğu bulunamadı');
const defs = {}, users = {}, sent = [];
const mkUser = (email, extra) => { const d = Object.assign({ email, name: '<b>Ali</b>' }, extra); return { get: k => d[k], set: (k, v) => { d[k] = v; }, increment: (k, n) => { d[k] = (d[k] || 0) + n; }, save: async () => {}, _d: d }; };
const Parse = { Cloud: { define: (n, f) => { defs[n] = f; } }, Query: function () { let e; this.equalTo = (k, v) => { e = v; }; this.first = async () => users[e] || null; }, User: {} };
new Function('Parse', 'getRateLimitKey', 'checkRateLimit', 'recordAttempt', '_aethrionMailOrThrow', 'require', 'Buffer', src.slice(a, b))(
  Parse, () => 'k', async () => {}, async () => {}, async (to, s, h) => { if (global.FAIL) throw new Error('E-posta gönderilemedi: x'); sent.push({ to, s, h }); }, require, Buffer);

(async () => {
  users['ali@x.com'] = mkUser('ali@x.com');
  // bilinmeyen adres: aynı yanıt, mail yok
  let r = await defs.sendVerificationCode({ params: { email: 'YOK@x.com' } }); assert(r.success); assert.strictEqual(sent.length, 0); console.log('ok hesap sızdırmaz');
  r = await defs.sendVerificationCode({ params: { email: ' ALI@x.com ' } }); assert(r.success && sent.length === 1 && sent[0].to === 'ali@x.com');
  assert(!/<b>Ali/.test(sent[0].h), 'ad HTML kaçışlı olmalı'); console.log('ok kod gönderilir, e-posta normalize, ad kaçışlı');
  const code = users['ali@x.com']._d.resetCode; assert(/^\d{6}$/.test(code));
  await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code: '000000', newPassword: 'yeni-sifre-1' } }), /Geçersiz/); console.log('ok yanlış kod reddedilir');
  await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code, newPassword: 'kisa' } }), /8 karakter/);
  r = await defs.resetPasswordWithCode({ params: { email: 'ALI@x.com', code, newPassword: 'yeni-sifre-1' } }); assert(r.success);
  assert.strictEqual(users['ali@x.com']._d.password, 'yeni-sifre-1'); assert.strictEqual(users['ali@x.com']._d.resetCode, null);
  await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code, newPassword: 'baska-sifre-1' } }), /Geçersiz/); console.log('ok kod tek kullanımlık');
  // 5 hatalı deneme kodu yakar
  await defs.sendVerificationCode({ params: { email: 'ali@x.com' } }); const c2 = users['ali@x.com']._d.resetCode;
  for (let i = 0; i < 5; i++) await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code: '999999', newPassword: 'yeni-sifre-1' } }));
  await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code: c2, newPassword: 'yeni-sifre-1' } }), /Çok fazla|Geçersiz/); console.log('ok deneme sınırı');
  // süresi dolmuş
  await defs.sendVerificationCode({ params: { email: 'ali@x.com' } }); users['ali@x.com']._d.resetCodeExpires = new Date(Date.now() - 1000);
  await assert.rejects(defs.resetPasswordWithCode({ params: { email: 'ali@x.com', code: users['ali@x.com']._d.resetCode, newPassword: 'yeni-sifre-1' } }), /süresi/); console.log('ok süresi dolan kod');
  // sağlayıcı hatası kullanıcıya yansır
  global.FAIL = true; await assert.rejects(defs.sendVerificationCode({ params: { email: 'ali@x.com' } }), /E-posta gönderilemedi/); global.FAIL = false; console.log('ok mail hatası sahte başarı döndürmez');

  // Apps Script geçidi
  const mails = []; let props = { APPS_SCRIPT_TOKEN: 'sir' };
  const ctx = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] }) }, MailApp: { sendEmail: o => mails.push(o), getRemainingDailyQuota: () => 100 },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + '/../apps-script/Code.gs', 'utf8'), ctx);
  const post = o => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } }).t);
  assert.strictEqual(post({ token: 'yanlis', to: 'a@b.co', subject: 's', html: '<p>x</p>' }).success, false);
  assert.strictEqual(post({ token: 'sir', to: 'gecersiz', subject: 's', html: '<p>x</p>' }).success, false);
  assert.strictEqual(mails.length, 0);
  assert.strictEqual(post({ token: 'sir', to: 'A@B.co', recipient: 'A@B.co', subject: 'Konu', html: '<p>Kod 123456</p>', text: 'Kod 123456', body: '<p>Kod 123456</p>' }).success, true);
  assert.strictEqual(mails.length, 1); assert.strictEqual(mails[0].to, 'a@b.co'); assert(/123456/.test(mails[0].htmlBody)); console.log('ok Apps Script geçidi');
  console.log('TÜM MAIL TESTLERİ GEÇTİ');
})().catch(e => { console.error(e); process.exit(1); });
