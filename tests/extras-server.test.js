/* AETHRION Extras sunucu testi (sahte Parse üzerinde): bilgi bankası, paylaşım, çalışma alanı, plan, dil koçu, takip, davet, destek, maliyet, rapor. */
const DB = {}; let seq = 1; const fns = {};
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
  ['kaynak parçaları', 'Belgeye göre cevap budur [K1].']
];
fns.superAI = async r => { const p = r.params.prompt; const hit = JSONS.filter(j => p.indexOf(j[0]) !== -1)[0]; return { reply: hit ? hit[1] : 'Merhaba, bu bir test yanıtıdır, uzun yeterli.', model: 'm' }; };
process.env.AETHRION_OPS_INGEST_TOKEN = 'x'.repeat(30);
const sent = [];
const shared = { enforceRateLimitStrict: async () => true, assertPublicHttps: async u => { if (!/^https:/.test(u)) throw new Error('https'); }, getAPIKey: async () => '', cleanResponse: t => t, tryResend: async (to, sub, html) => { sent.push({ to, sub, html }); return { success: true }; } };
require(require('path').resolve(__dirname, '..', 'back4app', 'aethrion-suite.js'))(shared);
require(require('path').resolve(__dirname, '..', 'back4app', 'aethrion-extras.js'))(shared);
let page = '<html><body>Fiyat: 1.299,90 TL</body></html>';
global.fetch = async url => {
  const u = String(url);
  if (u.indexOf('news.google.com') !== -1) return { ok: true, status: 200, text: async () => '<rss><channel><item><title><![CDATA[Haber A]]></title><link>https://x/a</link><pubDate>Mon</pubDate><source>Kaynak</source></item><item><title>Haber B</title><link>https://x/b</link></item></channel></rss>' };
  return { ok: true, status: 200, text: async () => page, arrayBuffer: async () => new ArrayBuffer(1) };
};
const call = (n, user, p, ip) => fns[n]({ params: p || {}, user, ip: ip || '1' });
let bad = 0; const ok = (c, m) => { if (!c) { console.log('FAIL', m); bad++; process.exitCode = 1; } else console.log('ok', m); };
const rej = async (pr, re, m) => { try { await pr; ok(false, m + ' (reddedilmedi)'); } catch (e) { ok(re.test(e.message), m + ' -> ' + e.message); } };
(async () => {
  const free = mkUser('u1', 'user', 'free', 'u1@x.com', 30), pro = mkUser('u2', 'user', 'pro'), adm = mkUser('u3', 'admin', 'free'), fnd = mkUser('u4', 'founder', 'free'), nw = mkUser('u5', 'user', 'free', 'yeni@x.com', 1);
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
  const tk = await call('aethrionSuiteTick', null, { token: 'x'.repeat(30) }); ok(tk.costGuard && tk.digest, 'tick maliyet + özet kancaları');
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
  console.log(bad ? 'BAŞARISIZ: ' + bad : 'TÜM EXTRAS TESTLERİ GEÇTİ');
})().catch(e => { console.log('FAIL', e.stack || e); process.exit(1); });
