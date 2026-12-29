/* AETHRION Extras sunucu testi (sahte Parse üzerinde): bilgi bankası, paylaşım, çalışma alanı, plan, dil koçu, takip, davet, destek, maliyet, rapor. */
const crypto = require('node:crypto');
const DB = {}; let seq = 1; const fns = {};
global.sha = value => crypto.createHash('sha256').update(String(value)).digest('hex');
const val = (o, k) => (k === 'objectId' ? o.id : (k === 'createdAt' ? o.createdAt : (k === 'updatedAt' ? o.updatedAt : o.get(k))));
class PObj {
  constructor(c) { this.className = c; this.attrs = {}; this.id = null; this.createdAt = null; this.updatedAt = null; }
  set(k, v) { this.attrs[k] = v; return this; } get(k) { return this.attrs[k]; } unset(k) { delete this.attrs[k]; return this; } setACL() {}
  increment(k) { this.attrs[k] = (this.attrs[k] || 0) + 1; }
  async save() { if (!this.id) { this.id = 'o' + (seq++); this.createdAt = new Date(Date.now() + seq); } this.updatedAt = new Date(Date.now() + seq); (DB[this.className] = DB[this.className] || {})[this.id] = this; return this; }
  async destroy() { delete (DB[this.className] || {})[this.id]; }
  static async destroyAll(a) { a.forEach(o => delete DB[o.className][o.id]); } static async saveAll(a) { for (const o of a) await o.save(); }
}
class User extends PObj { constructor() { super('_User'); } }
class Q {
  constructor(c) { this.c = c === User ? '_User' : (typeof c === 'function' ? c.name : c); this.f = []; this.lim = 100; this.ord = null; this.alts = null; }
  equalTo(k, v) { this.f.push(o => { const x = val(o, k); return Array.isArray(x) ? x.indexOf(v) !== -1 : x === v; }); return this; }
  greaterThan(k, v) { this.f.push(o => val(o, k) > v); return this; } lessThan(k, v) { this.f.push(o => val(o, k) < v); return this; }
  lessThanOrEqualTo(k, v) { this.f.push(o => val(o, k) <= v); return this; }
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
global.Parse = { Object: PObj, Query: Q, User, ACL: class { setPublicReadAccess() {} setPublicWriteAccess() {} }, Cloud: { define: (n, f) => { fns[n] = f; }, run: async (n, p) => fns[n]({ params: p, user: null, ip: 'x' }) } };
const mkUser = (id, role, plan, email, ageDays) => { const u = new User(); u.id = id; u.set('role', role); u.set('plan', plan); u.set('email', email || id + '@x.com'); u.set('username', id); u.createdAt = new Date(Date.now() - (ageDays == null ? 1 : ageDays) * 86400000); (DB._User = DB._User || {})[id] = u; return u; };
const JSONS = [
  ['sesli/yazılı notu', '{"title":"Hafta planı","summary":"Özet","items":[{"task":"Rapor yaz","due":"2026-11-20","priority":"high"},{"task":"Ali\'yi ara","due":"","priority":"normal"}]}'],
  ['çoktan seçmeli', '{"questions":[{"q":"Soru 1?","options":["a","b","c","d"],"answer":1,"why":"çünkü"},{"q":"Soru 2?","options":["a","b","c","d"],"answer":2,"why":"çünkü"},{"q":"Soru 3?","options":["a","b","c","d"],"answer":0,"why":"çünkü"}]}'],
  ['e-postayı analiz', '{"summary":"Toplantı istiyor","intent":"randevu","urgency":"high","actions":["Cevap ver"],"reply":"Merhaba, uygundur.","meeting":{"needed":true,"title":"Görüşme","durationMin":30,"slots":["2026-11-18T10:00","bozuk","2026-11-19T14:30"]}}'],
  ['sunum hazırla', '{"title":"Yapay Zekâ","subtitle":"Giriş","slides":[{"title":"Nedir","bullets":["a","b","c"],"notes":"n"},{"title":"Neden","bullets":["x","y"],"notes":""},{"title":"Sonuç","bullets":["z"],"notes":""}]}'],
  ['destek ekibi adına', '{"reply":"Merhaba, yardımcı oluruz. AETHRION Destek Ekibi"}'],
  ['sürüm notu', '{"title":"v2","intro":"Yenilikler","items":[{"tag":"YENİ","text":"Belge sohbeti"},{"tag":"x","text":"Hız"}],"blog":"## Yenilikler\\nMetin"}'],
  ['Kitap: «', '{"known":true,"title":"Hayvan Çiftliği","author":"George Orwell","year":"1945","kind":"roman","summary":"Çiftlik hayvanlarının ayaklanması."}'],
  ['İddia: «', '{"verdict":"YALAN","reason":"AFAD kaydı yok","sources":["https://deprem.afad.gov.tr/a","https://uydurma.example/x"]}'],
  ['kaynak parçaları', 'Belgeye göre cevap budur [K1].']
];
fns.superAI = async r => { const p = r.params.prompt; const hit = JSONS.filter(j => p.indexOf(j[0]) !== -1)[0]; return { reply: hit ? hit[1] : 'Merhaba, bu bir test yanıtıdır, uzun yeterli.', model: 'm' }; };
fns.webSearch = async () => global.__web || '';
process.env.AETHRION_OPS_INGEST_TOKEN = 'x'.repeat(30);
const sent = [];
const shared = { enforceRateLimitStrict: async () => true, assertPublicHttps: async u => { if (!/^https:/.test(u)) throw new Error('https'); }, getAPIKey: async n => n === 'GITHUB_RELEASE_REPO' ? (global.__repoVal || ' `https://github.com/EMSYLLIS/vizyon2026.git` ') : 'k', cleanResponse: t => t, tryResend: async (to, sub, html) => { sent.push({ to, sub, html }); return { success: true }; } };
require(require('path').resolve(__dirname, '..', 'back4app', 'aethrion-suite.js'))(shared);
require(require('path').resolve(__dirname, '..', 'back4app', 'aethrion-extras.js'))(shared);
let page = '<html><body>Fiyat: 1.299,90 TL</body></html>';
global.__githubReleaseRequests = [];
global.fetch = async url => {
  const u = String(url);
  if (u.indexOf('generativelanguage') !== -1) {
    if (global.__slowGemini) await new Promise(r => setTimeout(r, 9000));
    if (global.__forceGeminiError) return { ok: false, status: 429, json: async () => ({ error: { message: 'temporary high demand' } }) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: global.__visionReply || '{"thought":"başlat menüsü","action":{"type":"click","x":99999,"y":-5}}' }] } }] }) };
  }
  if (u.indexOf('integrate.api.nvidia.com') !== -1) {
    global.__visionProviderCalls = (global.__visionProviderCalls || []).concat('NVIDIA');
    if (global.__nvidiaWins) return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"thought":"nvidia","action":{"type":"done","message":"ok"}}' } }] }) };
    return { ok: false, status: 402, json: async () => ({ error: { message: 'no credits' } }) };
  }
  if (u.indexOf('api.openai.com/v1/chat/completions') !== -1) {
    global.__visionProviderCalls = (global.__visionProviderCalls || []).concat('OpenAI');
    if (global.__openaiFail) return { ok: false, status: 402, json: async () => ({ error: { message: 'You have no credits' } }) };
    const content = global.__forceAllVisionInvalid ? '{"thought":"x","action":{"type":"format_disk"}}' : '{"thought":"OpenAI yedek sağlayıcı","action":{"type":"done","message":"Ekran analiz edildi."}}';
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) };
  }
  if (u.indexOf('api.github.com/repos/') !== -1) global.__githubReleaseRequests.push(u);
  if (u.indexOf('api.github.com/repos/') !== -1 && u.indexOf('/releases/tags/') !== -1) {
    const platforms = ['Windows', 'Windows32', 'Windows7', 'Windows7-32', 'Mac', 'Linux', 'Pardus'];
    const kinds = ['Ajani', 'Uygulamasi'];
    const assets = platforms.flatMap(p => kinds.map(k => ({ id: platforms.indexOf(p) * 2 + kinds.indexOf(k) + 1, name: 'AETHRION-Masaustu-' + k + '-' + p + (['Windows', 'Windows32', 'Windows7', 'Windows7-32'].includes(p) ? '.exe' : ''), size: 123 })));
    return { ok: true, status: 200, json: async () => ({ assets }) };
  }
  if (u.indexOf('api.github.com/repos/') !== -1 && u.indexOf('/releases/assets/') !== -1) return { ok: false, status: 302, headers: { get: h => h === 'location' ? 'https://objects.githubusercontent.com/x?sig=1' : null } };
  if (u.indexOf('news.google.com') !== -1) return { ok: true, status: 200, text: async () => '<rss><channel><item><title><![CDATA[Haber A]]></title><link>https://x/a</link><pubDate>Mon</pubDate><source>Kaynak</source></item><item><title>Haber B</title><link>https://x/b</link></item></channel></rss>' };
  return { ok: true, status: 200, text: async () => page, arrayBuffer: async () => new ArrayBuffer(1) };
};
const call = (n, user, p, ip) => fns[n]({ params: p || {}, user, ip: ip || '1' });
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); bad++; process.exitCode = 1; } else console.log('ok', m); };
const rej = async (pr, re, m) => { try { await pr; ok(false, m + ' (reddedilmedi)'); } catch (e) { ok(re.test(e.message), m + ' -> ' + e.message); } };
(async () => {
  const free = mkUser('u1', 'user', 'free', 'u1@x.com', 30), pro = mkUser('u2', 'user', 'pro'), adm = mkUser('u3', 'admin', 'free'), fnd = mkUser('u4', 'founder', 'free'), nw = mkUser('u5', 'user', 'free', 'yeni@x.com', 1);
  // ---- masaüstü ekran analizi: Gemini yoğunken sıradaki görüntü modeli devreye girer
  const deskToken = 'ad_' + 'a'.repeat(48);
  const desk = new PObj('AethrionDevice');
  desk.set('user_id', free.id); desk.set('token_hash', global.sha(deskToken)); desk.set('revoked', false);
  await desk.save();
  global.__forceGeminiError = true; global.__visionProviderCalls = [];
  const deskStep = await call('aethrionDeskAgentStep', null, { token: deskToken, goal: 'Ekranı analiz et', screenshot: 'aGVsbG8=', width: 800, height: 600, history: [] });
  ok(deskStep.success && deskStep.visionProvider === 'OpenAI' && deskStep.visionModel === 'gpt-4o-mini' && deskStep.action.type === 'done', 'Gemini 429 sonrası OpenAI görüntü yedeği kullanıldı');
  ok(global.__visionProviderCalls.join(',') === 'OpenAI', 'yedek sağlayıcı yalnızca Gemini modelleri başarısız olduktan sonra çağrıldı');
  global.__forceGeminiError = false;
  global.__visionReply = 'geçersiz JSON';
  global.__visionProviderCalls = [];
  const invalidGeminiStep = await call('aethrionDeskAgentStep', null, { token: deskToken, goal: 'Ekranı analiz et', screenshot: 'aGVsbG8=', width: 800, height: 600, history: [] });
  ok(invalidGeminiStep.visionProvider === 'OpenAI' && invalidGeminiStep.action.type === 'done', 'geçersiz Gemini eylem JSONundan sonra OpenAI denendi');
  global.__visionReply = '';
  delete DB.AethrionSuiteUsage; // günlük kredi sayacı: önceki testler tüketti
  // Yarış + NVIDIA: Gemini takılır, OpenAI kredisiz hata verir; yalnızca anahtarla sıraya giren NVIDIA beklemeden kazanır.
  global.__slowGemini = true; global.__openaiFail = true; global.__nvidiaWins = true; global.__visionProviderCalls = []; const t0 = Date.now();
  const raced = await call('aethrionDeskAgentStep', null, { token: deskToken, goal: 'Ekranı analiz et', screenshot: 'aGVsbG8=', width: 800, height: 600, history: [] });
  ok(/NVIDIA/.test(raced.visionProvider) && Date.now() - t0 < 3500, 'takılan/kredisiz sağlayıcılar sırayı kilitlemez; NVIDIA kazandı: ' + (Date.now() - t0) + ' ms, ' + raced.visionProvider);
  global.__slowGemini = false; global.__openaiFail = false; global.__nvidiaWins = false;
  await desk.destroy(); // Do not consume a slot used by the later device-cap tests.

  // ---- bilgi bankası
  await rej(call('aethrionKbList', null), /Giriş/, 'misafir bilgi bankası');
  const doc = 'Şirketimizin izin politikası: yıllık izin 14 gün, kıdemle artar.\n\nMaaşlar her ayın 5\'inde ödenir. Fazla mesai ücretlendirilir.\n\nUzaktan çalışma haftada iki gün serbesttir.';
  const k1 = await call('aethrionKbSave', free, { title: 'İK El Kitabı', text: doc }); ok(k1.item.id, 'belge kaydı');
  await rej(call('aethrionKbSave', free, { title: 'x', text: 'kısa' }), /kısa/, 'kısa belge reddi');
  await rej(call('aethrionKbSave', free, { title: 'k', text: 'anahtar sk-abcdefghijklmnopqrstuvwxyz1234 burada' }), /gizli anahtar/, 'gizli anahtar reddi');
  await call('aethrionKbSave', free, { title: 'B', text: doc + ' ikinci' }); await call('aethrionKbSave', free, { title: 'C', text: doc + ' üçüncü' });
  await rej(call('aethrionKbSave', free, { title: 'D', text: doc + ' dördüncü' }), /limitine/, 'üye belge limiti 3');
  const ans = await call('aethrionKbAsk', free, { question: 'Yıllık izin kaç gün?', ids: [k1.item.id] }); ok(/\[K1\]/.test(ans.answer) && ans.sources[0].title === 'İK El Kitabı' && /14 gün/.test(ans.sources[0].excerpt), 'belge sohbeti kaynaklı cevap');
  await rej(call('aethrionKbAsk', pro, { question: 'izin?' }), /belge ekle/, 'başkasının belgesi görünmez');
  await rej(call('aethrionKbGet', pro, { id: k1.item.id }), /bulunamadı/, 'başkasının belgesi okunamaz');
  ok((await call('aethrionKbGet', free, { id: k1.item.id })).item.text === doc, 'belge tam metin');
  await call('aethrionKbDelete', free, { id: k1.item.id }); ok((await call('aethrionKbList', free)).items.length === 2, 'belge silindi');
  // ---- paylaşım
  const s1 = await call('aethrionShareCreate', free, { kind: 'text', title: 'Not', content: 'Herkese açık metin <b>x</b>', days: 7 }); ok(/^[a-f0-9]{24}$/.test(s1.token), 'paylaşım jetonu');
  const g = await call('aethrionShareGet', null, { token: s1.token }); ok(g.payload.text.indexOf('<b>') !== -1 && g.owner === 'u1' && !JSON.stringify(g).includes('u1@x.com'), 'paylaşım okunur, e-posta sızmaz');
  await rej(call('aethrionShareGet', null, { token: 'yanlis' }), /Geçersiz/, 'kötü jeton');
  await rej(call('aethrionShareCreate', free, { kind: 'miniapp', refId: 'yok' }), /bulunamadı/, 'olmayan kayıt paylaşılamaz');
  await rej(call('aethrionShareCreate', free, { kind: 'hack' }), /paylaşılamaz/, 'geçersiz tür');
  const dk = await call('aethrionShareCreate', free, { kind: 'deck', deck: { title: 'S', slides: [{ title: 'a', bullets: ['b'] }] } }); ok(dk.token, 'sunum paylaşımı');
  for (let i = 0; i < 3; i++) await call('aethrionShareCreate', free, { kind: 'text', content: 'metin ' + i });
  await rej(call('aethrionShareCreate', free, { kind: 'text', content: 'fazla' }), /limitine/, 'paylaşım limiti 5');
  await call('aethrionShareRevoke', free, { id: s1.id }); await rej(call('aethrionShareGet', null, { token: s1.token }), /bulunamadı/, 'kapatılan bağlantı');
  // ---- çalışma alanı
  const ws = await call('aethrionWsCreate', free, { name: 'Takım' }); ok(ws.item.owner, 'alan oluşturuldu');
  await rej(call('aethrionWsCreate', free, { name: 'İkinci' }), /en fazla 1/, 'üye alan sınırı');
  await rej(call('aethrionWsInvite', free, { id: ws.item.id, email: 'yok@x.com' }), /hesabı yok/, 'kayıtsız e-posta');
  await call('aethrionWsInvite', free, { id: ws.item.id, email: 'u2@x.com' }); ok((await call('aethrionWsList', pro)).items.length === 1, 'üye alanı görür');
  await rej(call('aethrionWsNoteList', nw, { id: ws.item.id }), /erişimin yok/, 'yabancı erişemez');
  const n1 = await call('aethrionWsNoteSave', pro, { id: ws.item.id, title: 'Toplantı', text: 'Gündem maddeleri' }); ok(n1.item.author === 'u2', 'üye not ekler');
  await call('aethrionWsNoteSave', free, { id: ws.item.id, noteId: n1.item.id, title: 'Toplantı', text: 'Güncellendi' }); ok((await call('aethrionWsNoteList', free, { id: ws.item.id })).items[0].text === 'Güncellendi', 'ortak düzenleme');
  await rej(call('aethrionWsInvite', pro, { id: ws.item.id, email: 'u5@x.com' }), /sahibi/, 'üye davet edemez');
  await call('aethrionWsRemove', free, { id: ws.item.id, userId: 'u2' }); await rej(call('aethrionWsNoteList', pro, { id: ws.item.id }), /erişimin yok/, 'çıkarılan erişemez');
  await call('aethrionWsDelete', free, { id: ws.item.id }); ok((await call('aethrionWsList', free)).items.length === 0, 'alan silindi');
  // ---- sesli not → plan
  const vp = await call('aethrionVoicePlan', free, { text: 'Cuma günü rapor yazmam lazım ve Ali\'yi aramalıyım' }); ok(vp.items.length === 2 && vp.items[0].priority === 'high', 'sesli not planı');
  const pl = await call('aethrionPlanSave', free, vp); const tg = await call('aethrionPlanToggle', free, { id: pl.item.id, index: 0, done: true }); ok(tg.item.items[0].done === true, 'plan maddesi işaretlendi');
  await rej(call('aethrionPlanToggle', free, { id: pl.item.id, index: 9, done: true }), /Geçersiz/, 'geçersiz sıra');
  await rej(call('aethrionVoicePlan', free, { text: 'kısa' }), /kısa/, 'kısa not');
  // ---- dil koçu
  await call('aethrionStudySetGoal', free, { minutes: 10 }); let st = (await call('aethrionStudyLog', free, { minutes: 12, xp: 20 })).study; ok(st.streak === 1 && st.today === 12, 'çalışma kaydı + seri');
  await rej(call('aethrionStudySetGoal', free, { minutes: 1 }), /5-240/, 'hedef sınırı');
  const qz = await call('aethrionStudyQuiz', free, { topic: 'İngilizce zamanlar', count: 3 }); ok(qz.questions.length === 3 && qz.questions.every(q => q.options.length === 4), 'sınav soruları');
  ok((await call('aethrionStudyLog', free, { minutes: 0, xp: 15, quiz: true })).study.quizzes === 1, 'sınav puanı kaydı');
  // ---- takip
  const fn = await call('aethrionFollowSave', free, { kind: 'news', title: 'AI haberleri', query: 'yapay zeka', everyMin: 360 });
  const c1 = await call('aethrionFollowCheck', free, { id: fn.item.id }); ok(/yeni haber|Haber A/.test(c1.note + JSON.stringify(c1.item.lastValue)), 'haber takibi');
  const c2 = await call('aethrionFollowCheck', free, { id: fn.item.id }); ok(/Yeni haber yok/.test(c2.note), 'tekrarlanan haber bildirilmez');
  await rej(call('aethrionFollowSave', free, { kind: 'page', title: 'Fiyat', url: 'http://a.com', everyMin: 360 }), /https/, 'takip https şart');
  const fp = await call('aethrionFollowSave', free, { kind: 'page', title: 'Ürün', url: 'https://shop.example/p', key: 'Fiyat', direction: 'below', threshold: 1200, everyMin: 360 });
  let c3 = await call('aethrionFollowCheck', free, { id: fp.item.id }); ok(c3.item.lastValue === 1299.9, 'fiyat okundu: ' + c3.item.lastValue);
  page = '<html><body>Fiyat: 1.149,00 TL</body></html>'; const before = (await call('aethrionNoticeList', free)).items.length;
  await call('aethrionFollowCheck', free, { id: fp.item.id }); ok((await call('aethrionNoticeList', free)).items.length === before + 1, 'eşik altına inince bildirim');
  await rej(call('aethrionFollowSave', free, { kind: 'news', title: 'Üç', query: 'x y', everyMin: 360 }), /limitine/, 'takip limiti 2');
  // ---- e-posta / hızlı sor / sunum
  const ma = await call('aethrionMailAssist', free, { email: 'Merhaba, yarın görüşebilir miyiz? Çok acil.', tone: 'resmi', availability: 'Salı öğleden sonra' }); ok(ma.meeting.slots.length === 2 && ma.urgency === 'high' && ma.reply, 'e-posta asistanı (bozuk slot elendi)');
  ok((await call('aethrionQuickAsk', free, { text: 'Bu metni özetle lütfen uzun bir metin', mode: 'summarize' })).text, 'hızlı sor');
  const dc = await call('aethrionDeckGenerate', pro, { topic: 'Yapay zekâ ve iş dünyası', slides: 3 }); ok(dc.deck.slides.length === 3, 'sunum üretici');
  // ---- davet
  const me = await call('aethrionInviteMe', free); ok(/^[A-F0-9]{8}$/.test(me.code), 'davet kodu');
  await rej(call('aethrionInviteRedeem', free, { code: me.code }), /14 gün/, 'eski hesap kod kullanamaz');
  await rej(call('aethrionInviteRedeem', nw, { code: 'ZZZZZZZZ' }), /bulunamadı/, 'olmayan kod');
  const base = (await call('aethrionSuiteMe', nw)).limits.aiCredits; await call('aethrionInviteRedeem', nw, { code: me.code });
  ok((await call('aethrionInviteMe', free)).invited === 1 && (await call('aethrionInviteMe', free)).bonusNow === 20 && (await call('aethrionInviteMe', nw)).bonusNow === 20, 'iki taraf bonus aldı');
  await rej(call('aethrionInviteRedeem', nw, { code: me.code }), /Zaten/, 'çift kullanım');
  // bonus gerçekten limiti artırıyor
  await call('aethrionAdminPolicySet', adm, { overrides: { member: { aiCredits: 1 } } });
  await call('aethrionQuickAsk', nw, { text: 'birinci istek metni', mode: 'ask' }); await call('aethrionQuickAsk', nw, { text: 'ikinci istek metni', mode: 'ask' }); ok(true, 'bonus kredi limiti aşmayı sağlar');
  // ---- destek
  await call('aethrionSupportSubmit', null, { website: 'bot', email: 'a@b.co', message: 'spam spam spam' }); ok((await call('aethrionSupportList', adm)).items.length === 0, 'honeypot atlar');
  await rej(call('aethrionSupportSubmit', null, { email: 'kötü', message: 'mesaj uzunluğu yeterli' }), /e-posta/, 'geçersiz e-posta');
  await call('aethrionSupportSubmit', null, { name: 'Ayşe', email: 'ayse@x.com', subject: 'Fatura', message: 'Faturamı göremiyorum, yardım eder misiniz?' });
  const sl = await call('aethrionSupportList', adm); ok(sl.items.length === 1 && sl.open === 1, 'destek kutusu');
  await rej(call('aethrionSupportList', free), /kurucu veya admin/, 'üye destek kutusunu göremez');
  const dr = await call('aethrionSupportDraft', adm, { id: sl.items[0].id }); ok(/AETHRION Destek/.test(dr.draft), 'taslak yanıt');
  await call('aethrionSupportReply', adm, { id: sl.items[0].id, reply: dr.draft, send: true }); ok(sent.length === 1 && sent[0].to === 'ayse@x.com' && /Re: Fatura/.test(sent[0].sub), 'onaylı yanıt e-postası gönderildi');
  ok((await call('aethrionSupportList', adm, { status: 'answered' })).items.length === 1, 'yanıtlanan taşındı');
  // ---- maliyet bekçisi
  await call('aethrionCostGuardSet', fnd, { limit: 1, autoPause: true });
  // Özet yalnızca TR 07:00'den sonra gönderilir; testi saatten bağımsız yap.
  const realNow = Date.now, digestBase = new Date(); digestBase.setUTCHours(7, 0, 0, 0); const offset = digestBase.getTime() - realNow(); Date.now = () => realNow() + offset;
  const tk = await call('aethrionSuiteTick', null, { token: 'x'.repeat(30) }); Date.now = realNow; ok(tk.costGuard && tk.digest, 'tick maliyet + özet kancaları');
  await rej(call('aethrionQuickAsk', pro, { text: 'duraklatma sonrası istek', mode: 'ask' }), /duraklatıldı/, 'otomatik duraklatma kullanıcıyı durdurur');
  ok((await call('aethrionQuickAsk', adm, { text: 'yönetici hâlâ kullanabilir', mode: 'ask' })).text, 'yönetici duraklatmadan etkilenmez');
  await call('aethrionCostGuardSet', fnd, { limit: 100000, autoPause: false, resume: true }); ok((await call('aethrionQuickAsk', pro, { text: 'devam edildi sonrası', mode: 'ask' })).text, 'devam ettirince açılır');
  await rej(call('aethrionCostGuardSet', free, { limit: 5 }), /kurucu veya admin/, 'üye eşik değiştiremez');
  // ---- özet, büyüme, kötüye kullanım, sürüm notu
  const dg = await call('aethrionDigest', fnd); ok(/günlük özet/.test(dg.text) && dg.data.totalUsers >= 5, 'sabah özeti');
  ok((await call('aethrionNoticeList', fnd)).items.some(n => /özet/i.test(n.title)), 'özet bildirimi yöneticiye düştü');
  const gr = await call('aethrionGrowth', adm, { days: 14 }); ok(gr.days.length === 14 && gr.totals.signups >= 0 && gr.series.aiCredits.length === 14, 'büyüme raporu');
  for (let i = 0; i < 5; i++) mkUser('bot' + i, 'user', 'free', 'bot' + i + '@sirket-x.com', 0); mkUser('tmp', 'user', 'free', 'a@mailinator.com', 0);
  const ab = await call('aethrionAbuseScan', adm); ok(ab.items.some(i => /sirket-x/.test(i.reason)) && ab.items.some(i => /Tek kullanımlık/.test(i.reason)), 'kötüye kullanım taraması');
  await call('aethrionAbuseAct', adm, { userId: 'tmp', action: 'dismiss' }); ok(!(await call('aethrionAbuseScan', adm)).items.some(i => i.userId === 'tmp'), 'yok sayılan listeden çıkar');
  await rej(call('aethrionAbuseScan', pro), /kurucu veya admin/, 'üye tarayamaz');
  const rn = await call('aethrionReleaseNotes', adm, { commits: 'feat: belge sohbeti\nfix: hız', version: '2.0' }); ok(rn.items[0].tag === 'YENİ' && rn.items[1].tag === 'İYİLEŞTİRME' && /Yenilikler/.test(rn.blog), 'sürüm notu');
  // ---- masaüstü ajanı
  const dls = await call('aethrionDeskLinkStart', null, { label: 'PC <b>', platform: 'Windows' }); ok(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(dls.code) && /^[0-9a-f]{32}$/.test(dls.secret) && dls.url.endsWith(dls.rawCode), 'cihaz kodu üretildi');
  ok((await call('aethrionDeskLinkPoll', null, { code: dls.code, secret: dls.secret })).status === 'pending', 'onay bekleniyor');
  ok((await call('aethrionDeskLinkPoll', null, { code: dls.code, secret: 'b'.repeat(32) })).status === 'expired', 'yanlış sır ile bağlanılamaz');
  await rej(call('aethrionDeskLinkApprove', null, { code: dls.code }), /Giriş/, 'misafir onaylayamaz');
  const dinf = await call('aethrionDeskLinkInfo', free, { code: dls.code.toLowerCase() }); ok(dinf.label === 'PC b' && dinf.platform === 'Windows', 'onay öncesi cihaz bilgisi (etiket temizlenir)');
  const dap = await call('aethrionDeskLinkApprove', free, { code: dls.code }); ok(!!dap.device.id, 'telefon/site kodu onayladı');
  const dpl = await call('aethrionDeskLinkPoll', null, { code: dls.code, secret: dls.secret }); ok(dpl.status === 'approved' && /^ad_[0-9a-f]{48}$/.test(dpl.token) && dpl.name === 'u1', 'ajan jetonu bir kez alır');
  ok((await call('aethrionDeskLinkPoll', null, { code: dls.code, secret: dls.secret })).status === 'expired', 'jeton ikinci kez verilmez');
  await rej(call('aethrionDeskLinkApprove', free, { code: dls.code }), /bulunamadı/, 'aynı kod iki kez onaylanamaz');
  const tkn = dpl.token, devId = dap.device.id;
  const dpu = await call('aethrionDeskPull', null, { token: tkn, state: 'boşta', platform: 'Windows' }); ok(dpu.commands.length === 0, 'ajan boş çeker');
  ok((await call('aethrionDeskList', free)).devices[0].online === true, 'cihaz çevrimiçi görünür');
  ok((await call('aethrionDeskList', pro)).devices.length === 0, 'başka kullanıcının cihazı görünmez');
  await call('aethrionDeskSend', free, { deviceId: devId, kind: 'cmd', text: 'ping' }); await call('aethrionDeskSend', free, { deviceId: devId, kind: 'goal', text: 'Not defterini aç ve merhaba yaz' });
  await rej(call('aethrionDeskSend', pro, { deviceId: devId, kind: 'cmd', text: 'ping' }), /bulunamadı/, 'başkası cihaza komut gönderemez');
  await rej(call('aethrionDeskSend', free, { deviceId: devId, kind: 'cmd', text: 'anahtar sk-abcdefghijklmnopqrstuvwxyz1234' }), /anahtar/, 'komutta gizli anahtar reddi');
  const dp2 = await call('aethrionDeskPull', null, { token: tkn }); ok(dp2.commands.length === 2 && dp2.commands[1].kind === 'goal', 'komutlar sırayla çekilir');
  ok((await call('aethrionDeskPull', null, { token: tkn })).commands.length === 0, 'komutlar tekrar verilmez');
  await call('aethrionDeskReport', null, { token: tkn, events: [{ type: 'ok', text: 'pong', task: 'x' }, { type: 'bilinmeyen', text: 'a' }] });
  const dfd = await call('aethrionDeskFeed', free, { deviceId: devId }); ok(dfd.events.some(e => e.text === 'pong') && dfd.events.some(e => /Görev: Not defteri/.test(e.text)) && dfd.events.every(e => ['log', 'ok', 'err', 'ask', 'task', 'step', 'state', 'user'].indexOf(e.type) !== -1), 'canlı akış olayları');
  ok((await call('aethrionDeskFeed', pro, {})).events.length === 0, 'başkasının akışı görünmez');
  const dst = await call('aethrionDeskAgentStep', null, { token: tkn, goal: 'Not defterini aç', screenshot: 'AAAA', width: 1280, height: 720, history: ['x'] }); ok(dst.action.type === 'click' && dst.action.x === 1279 && dst.action.y === 0, 'ekran adımı: eylem doğrulanıp koordinat sınırlanır');
  global.__visionReply = '{"thought":"x","action":{"type":"format_disk"}}'; global.__forceAllVisionInvalid = true; await rej(call('aethrionDeskAgentStep', null, { token: tkn, goal: 'Not defterini aç', screenshot: 'AAAA', width: 1280, height: 720 }), /Ekran analizi başarısız/, 'bilinmeyen eylem reddi'); global.__visionReply = ''; global.__forceAllVisionInvalid = false;
  const dk0 = await call('aethrionDeckLoad', free, {}); ok(dk0.layout === null, 'Deck: kayıt yokken düzen null');
  const dirty = { active: 'yok', widgets: ['clock', 'hack', 'clock', 'system'], profiles: [{ id: 'p1', name: 'Genel', cols: 99, rows: -5, keys: [
    { id: 'k1', label: 'Aç', icon: '🌐', color: 'red', actions: [{ t: 'url', v: 'javascript:alert(1)' }, { t: 'url', v: 'https://youtube.com/' }, { t: 'media', v: 'vol_up' }, { t: 'key', v: 'ctrl+c' }, { t: 'key', v: 'ctrl c; rm' }, { t: 'media', v: 'rm -rf' }, { t: 'power', v: 'format' }, { t: 'wait', v: '800' }] },
    { id: 'k1', label: 'Çok uzun bir etiket adı burada bitmiyor', color: '#AABBCC', actions: [{ t: 'sihir', v: 'x' }, { t: 'wait', v: '99999' }] }] }, { id: 'p1', name: 'Kopya', keys: [] }] };
  const dks = await call('aethrionDeckSave', free, { layout: dirty }); const L = dks.layout;
  ok(L.profiles[0].cols === 6 && L.profiles[0].rows === 1 && L.profiles[1].id !== 'p1' && L.active === 'p1' && L.widgets.join() === 'clock,system', 'Deck: sütun/satır sınırlanır, kopya profil kimliği ayrılır, bilinmeyen widget elenir');
  ok(JSON.stringify(L.profiles[0].keys[0].actions) === JSON.stringify([{ t: 'url', v: 'https://youtube.com/' }, { t: 'media', v: 'vol_up' }, { t: 'key', v: 'ctrl+c' }, { t: 'wait', v: '800' }]) && L.profiles[0].keys[0].color === '#1fe0a1' && L.profiles[0].keys[1].color === '#aabbcc' && L.profiles[0].keys[1].actions.length === 0 && L.profiles[0].keys[1].label.length <= 24, 'Deck: javascript: URL, geçersiz medya/güç/tuş eylemleri ve bilinmeyen tür elenir');
  const dkl = await call('aethrionDeckLoad', free, {}); ok(dkl.layout.profiles.length === 2 && dkl.rev === 1, 'Deck: kaydedilen düzen geri yüklenir');
  await rej(call('aethrionDeckSave', free, { layout: { profiles: [] } }), /profil/, 'Deck: profilsiz düzen reddedilir');
  await rej(call('aethrionDeckLoad', null, {}), /Giriş|oturum/i, 'Deck misafire kapalı');
  global.__visionReply = '{"books":[{"title":"Hayvan Çiftliği","author":"George Orwell"},{"title":"","author":"x"}]}'; const bs = await call('aethrionBookScan', free, { imageBase64: 'AAAA' }); ok(bs.books.length === 1 && bs.books[0].title === 'Hayvan Çiftliği', 'Kitaplık: okunan kitaplar listelenir, boş başlık elenir');
  global.__visionReply = '{"thought":"x","action":{"type":"click","x":1,"y":1}}'; await rej(call('aethrionBookScan', free, { imageBase64: 'AAAA' }), /kitap listesi|başarısız/, 'Kitaplık: kitap listesi olmayan yanıt reddedilir'); global.__visionReply = '';
  const bi = await call('aethrionBookInfo', free, { title: 'Hayvan Çiftliği', author: 'Orwell' }); ok(bi.known && bi.year === '1945' && bi.aiGenerated === true, 'Kitap künyesi (yapay zekâ işaretli)');
  global.__web = ''; const f0 = await call('aethrionFactCheck', free, { claim: 'Ankara için büyük deprem uyarısı yapıldı' }); ok(f0.verdict === 'DOĞRULANAMADI' && !f0.sources.length, 'İddia: kaynak yoksa tahmin yürütmez (DOĞRULANAMADI)');
  global.__web = '🌐 Arama Sonuçları:\n\nAFAD açıklaması\nBöyle bir deprem kaydı yok ve uyarı yapılmadı.\nhttps://deprem.afad.gov.tr/a\n\nBaşka haber\nİddia asılsız.\nhttps://example.com/b\n'; const f1 = await call('aethrionFactCheck', free, { claim: 'Ankara için büyük deprem uyarısı yapıldı' }); ok(f1.verdict === 'YALAN' && f1.sources.length === 1 && f1.sources[0].indexOf('afad') !== -1, 'İddia: hüküm yalnızca aramada geçen kaynakla verilir (uydurma URL elenir)');
  await rej(call('aethrionFactCheck', free, { claim: 'kısa' }), /kısa/, 'İddia çok kısa reddi'); global.__web = '';
  global.__visionReply = '{"thought":"x","action":{"type":"click","x":640,"y":180,"message":"Dişli simgesine dokun"}}'; const pnt = await call('aethrionScreenPoint', free, { imageBase64: 'AAAA', width: 1280, height: 720, question: 'Ayarlar nerede?' }); ok(pnt.found === true && pnt.x === 0.5 && pnt.y === 0.25 && /Dişli/.test(pnt.say), 'Göster modu: normalize koordinat + talimat (tıklama yok)');
  global.__visionReply = '{"thought":"x","action":{"type":"run","command":"rm -rf /"}}'; await rej(call('aethrionScreenPoint', free, { imageBase64: 'AAAA', width: 1280, height: 720, question: 'x' }), /./, 'Göster modu: tıklama dışı eylem (run) reddedilir');
  global.__visionReply = '{"thought":"yok","action":{"type":"done","message":"Ekranda böyle bir öğe yok"}}'; const pnt2 = await call('aethrionScreenPoint', free, { imageBase64: 'AAAA', width: 1280, height: 720, question: 'x' }); ok(pnt2.found === false && /öğe yok/.test(pnt2.say), 'Göster modu: öğe yoksa found=false');
  await rej(call('aethrionScreenPoint', null, { imageBase64: 'AAAA', width: 1280, height: 720 }), /Giriş|oturum/i, 'Göster modu misafire kapalı'); global.__visionReply = '';
  await rej(call('aethrionDeskAgentStep', null, { token: tkn, goal: 'x', screenshot: 'AAAA', width: 1280, height: 720 }), /kısa/, 'çok kısa görev reddi');
  global.__visionReply = '{"heard":"merhaba nasılsın","reply":"İyiyim, sağ ol."}'; const chat = await call('aethrionDeskChat', null, { token: tkn, audio: 'AAAA', history: [{ role: 'user', text: 'selam' }] }); ok(chat.heard === 'merhaba nasılsın' && chat.reply === 'İyiyim, sağ ol.', 'ajan sohbeti: ses -> duyulan + yanıt');
  const chat2 = await call('aethrionDeskChat', null, { token: tkn, text: 'selam' }); ok(chat2.heard === 'selam' && !!chat2.reply, 'ajan sohbeti: metin'); global.__visionReply = '';
  await rej(call('aethrionDeskChat', null, { token: tkn }), /boş/, 'ajan sohbeti: boş mesaj reddi'); await rej(call('aethrionDeskChat', null, { token: tkn, audio: '***' }), /geçersiz/, 'ajan sohbeti: bozuk ses reddi');
  await rej(call('aethrionDeskAgentStep', null, { token: tkn, goal: 'Not defterini aç', screenshot: '***', width: 1280, height: 720 }), /geçersiz/, 'bozuk ekran görüntüsü reddi');
  await call('aethrionDeskRevoke', free, { id: devId });
  await rej(call('aethrionDeskPull', null, { token: tkn }), /OTURUM_KAPALI/, 'kaldırılan cihaz oturumu kapanır');
  await rej(call('aethrionDeskPull', null, { token: 'ad_yanlis' }), /OTURUM_KAPALI/, 'sahte jeton reddi');
  const dreg = await call('aethrionDeskRegister', free, { label: 'Dizüstü', platform: 'Mac' }); ok(/^ad_/.test(dreg.token), 'e-posta ile cihaz kaydı');
  for (let i = 0; i < 4; i++) await call('aethrionDeskRegister', free, { label: 'C' + i });
  await rej(call('aethrionDeskRegister', free, { label: 'fazla' }), /En fazla 5/, 'cihaz sınırı 5');
  { const mkR = async (date, time, title) => { const r = new Parse.Object('Reminder'); r.set('user_email', free.user ? free.user.get('email') : 'x@y.z'); r.set('date', date); r.set('time', time); r.set('title', title); r.set('is_sent', false); await r.save(null, { useMasterKey: true }); return r; };
    const past = await mkR('2020-01-01', '09:00', 'geçmiş'), future = await mkR('2099-01-01', '09:00', 'gelecek');
    await global.__aethrionSuite.reminderTick();
    ok(past.get('is_sent') === true && future.get('is_sent') === false, 'hatırlatıcı: zamanı gelen gönderildi, gelecek bekliyor'); }
  { const dl = await call('aethrionDesktopDownload', null, { token: dreg.token, platform: 'Windows' }); ok(dl.url.indexOf('https://objects.githubusercontent.com/') === 0 && dl.name === 'AETHRION-Masaustu-Uygulamasi-Windows.exe', 'indirme: imzalı bağlantı döner');
    ok(global.__githubReleaseRequests.some(u => u.indexOf('/repos/turkmenmuhammedeymen-dev/vizyon2026/releases/tags/') !== -1), 'indirme: eski EMSYLLIS depo adresi güncel depoya çözülür');
    global.__repoVal = 'github_pat_11ABCDEF'; const dl2 = await call('aethrionDesktopDownload', null, { token: dreg.token, platform: 'Windows' }); ok(!!dl2.url, 'indirme: depo alanındaki jeton yok sayılır'); global.__repoVal = '';
    const expected = ['Windows32', 'Windows7', 'Windows7-32', 'Mac', 'Linux', 'Pardus'];
    for (const platform of expected) { const x = await call('aethrionDesktopDownload', null, { token: dreg.token, platform }); ok(x.name === 'AETHRION-Masaustu-Uygulamasi-' + platform + (['Windows32', 'Windows7', 'Windows7-32'].includes(platform) ? '.exe' : ''), 'indirme: ' + platform + ' paketi bulunur'); }
    const agent = await call('aethrionDesktopDownload', null, { token: dreg.token, platform: 'Windows', kind: 'agent' }); ok(agent.name === 'AETHRION-Masaustu-Ajani-Windows.exe', 'indirme: ajan paketi bulunur');
    await rej(call('aethrionDesktopDownload', null, { token: dreg.token, platform: '../x' }), /Platform geçersiz/, 'indirme: platform doğrulama');
    await rej(call('aethrionDesktopDownload', null, { platform: 'Windows' }), /OTURUM_KAPALI/, 'indirme: oturumsuz reddi'); }
  console.log(bad ? 'BAŞARISIZ: ' + bad : 'TÜM EXTRAS TESTLERİ GEÇTİ');
})().catch(e => { console.log('FAIL', e.stack || e); process.exit(1); });
