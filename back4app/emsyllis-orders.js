'use strict';
/* EMSYLLIS ortak sipariş modülü (Back4App Cloud Code) — sağlayıcıdan bağımsız satın alma.
   Stripe/iyzico gibi otomatik ödeme yokken (veya hazır değilken) kullanıcı "Paketi yükselt" dediğinde SİPARİŞ oluşur:
   referans kodu + ödeme talimatı (Config: PAYMENT_INSTRUCTIONS) gösterilir. Yönetici ödemeyi doğrulayıp siparişi onaylayınca paket açılır.
   Elle onaylanan paketler 31 gün sürer; süre dolunca sweep işi planı Free'ye düşürür. Sipariş verisi: <Sınıf>Order. */
const nodeCrypto = require('crypto');
module.exports = function registerOrders(Parse, opts) {
  const MASTER = { useMasterKey: true };
  const P = opts.fnPrefix, ORDER = opts.classPrefix + 'Order', PAYMENT = opts.paymentClass || (opts.classPrefix + 'Payment');
  const PLANS = opts.plans, PAID = opts.paidPlans, ENFORCED = new Set(opts.enforced || []);
  const isStaff = opts.isStaff || (() => false), getConfig = opts.getConfig || (async () => '');
  const DAYS = 31, hits = new Map();
  const mk = (c, d) => { const o = new (Parse.Object.extend(c))(); Object.keys(d).forEach(k => o.set(k, d[k])); return o; };
  const need = r => { if (!r.user) throw new Error('Önce giriş yapmalısın.'); return r.user; };
  function rl(r, name, max) { const k = name + '|' + (r.user ? r.user.id : (r.ip || 'a')), now = Date.now(); const a = (hits.get(k) || []).filter(t => now - t < 60000); if (a.length >= max) throw new Error('Çok fazla istek. Biraz bekle.'); a.push(now); hits.set(k, a); }
  const cfg = async k => String(process.env[k] || await getConfig(k) || '');
  const planLabel = id => (PLANS[id] && PLANS[id].label) || id;
  const priceOf = id => Number((PLANS[id] && PLANS[id].price_try) || 0);
  const unenforced = id => Object.keys(PLANS[id].limits).filter(k => !ENFORCED.has(k));
  const setPlan = opts.setPlan || (async (user, plan) => { user.set('plan', plan); await user.save(null, MASTER); });
  const clearPlan = opts.clearPlan || (async (user, plan) => { if (String(user.get('plan')) === plan) { user.set('plan', opts.freePlanId || 'free'); await user.save(null, MASTER); } });
  const refCode = () => nodeCrypto.randomBytes(5).toString('hex').toUpperCase();
  async function staffOnly(r) { const u = need(r); if (!(await isStaff(u))) throw new Error('Bu işlem için yetkin yok.'); return u; }

  Parse.Cloud.define(P + 'OrderCreate', async request => {
    const user = need(request); rl(request, P + 'OrderCreate', 5);
    const plan = String((request.params || {}).plan || '');
    if (PAID.indexOf(plan) === -1) throw new Error('Geçersiz paket.');
    const amount = priceOf(plan); if (!(amount > 0)) throw new Error('Bu paket için fiyat belirlenmemiş; sipariş açılmadı.');
    const miss = unenforced(plan); if (miss.length) throw new Error('Bu paketin bazı özellikleri henüz sunucuda uygulanmıyor; sipariş açılmadı.');
    if (await isStaff(user)) throw new Error('Yönetici hesapları ödeme yapmadan tüm özelliklere sahiptir.');
    const pending = await new Parse.Query(ORDER).equalTo('user_id', user.id).equalTo('status', 'pending').limit(10).find(MASTER);
    const same = pending.find(o => o.get('plan') === plan); if (same) return { success: true, order: out(same, await instructions()), existing: true };
    if (pending.length >= 3) throw new Error('Bekleyen en fazla 3 siparişin olabilir. Önce mevcutlarını tamamla.');
    const row = mk(ORDER, { user_id: user.id, email: user.get('email') || '', plan, status: 'pending', ref: refCode(), amount_try: amount });
    await row.save(null, MASTER);
    return { success: true, order: out(row, await instructions()) };
  });
  async function instructions() { return (await cfg('PAYMENT_INSTRUCTIONS')) || 'Ödeme yöntemi çok yakında burada açıklanacak. Referans kodunu sakla; ödeme yöntemi açıldığında siparişin bu kodla tamamlanır.'; }
  function out(row, text) { const amt = Number(row.get('amount_try') || priceOf(row.get('plan')) || 0); return { ref: row.get('ref'), plan: row.get('plan'), label: planLabel(row.get('plan')), amount_try: amt, amount_label: amt ? '₺' + amt + ' (aylık, 31 gün)' : '', status: row.get('status'), instructions: text }; }
  Parse.Cloud.define(P + 'MyOrders', async request => {
    const user = need(request); const rows = await new Parse.Query(ORDER).equalTo('user_id', user.id).descending('createdAt').limit(20).find(MASTER);
    return { success: true, orders: rows.map(r => out(r, '')) };
  });
  Parse.Cloud.define(P + 'OrderList', async request => {
    await staffOnly(request); const status = String((request.params || {}).status || 'pending');
    const rows = await new Parse.Query(ORDER).equalTo('status', status).descending('createdAt').limit(100).find(MASTER);
    return { success: true, orders: rows.map(r => ({ id: r.id, ref: r.get('ref'), user_id: r.get('user_id'), email: r.get('email'), plan: r.get('plan'), amount_try: Number(r.get('amount_try') || priceOf(r.get('plan')) || 0), status: r.get('status') })) };
  });
  Parse.Cloud.define(P + 'OrderApprove', async request => {
    const staff = await staffOnly(request); rl(request, P + 'OrderApprove', 30);
    const row = await new Parse.Query(ORDER).equalTo('objectId', String((request.params || {}).orderId || '')).first(MASTER);
    if (!row) throw new Error('Sipariş bulunamadı.'); if (row.get('status') !== 'pending') throw new Error('Bu sipariş zaten işlendi.');
    const user = await new Parse.Query(Parse.User).equalTo('objectId', row.get('user_id')).first(MASTER); if (!user) throw new Error('Kullanıcı bulunamadı.');
    const plan = row.get('plan'); if (PAID.indexOf(plan) === -1) throw new Error('Paket geçersiz.');
    const until = new Date(Date.now() + DAYS * 86400000);
    await mk(PAYMENT, { session_id: 'manual_' + row.get('ref'), user_id: user.id, plan, status: 'active', subscription_id: '', customer_id: '', manual: true, period_end: until }).save(null, MASTER);
    await setPlan(user, plan);
    row.set('status', 'approved'); row.set('approved_by', staff.id); row.set('period_end', until); await row.save(null, MASTER);
    return { success: true, plan, until: until.toISOString() };
  });
  Parse.Cloud.define(P + 'OrderReject', async request => {
    await staffOnly(request); const row = await new Parse.Query(ORDER).equalTo('objectId', String((request.params || {}).orderId || '')).first(MASTER);
    if (!row || row.get('status') !== 'pending') throw new Error('Bekleyen sipariş bulunamadı.'); row.set('status', 'rejected'); await row.save(null, MASTER); return { success: true };
  });
  /* Süresi dolan elle onaylı paketleri düşürür (günlük iş). */
  async function sweep(now) {
    now = now || new Date(); let ended = 0;
    const rows = await new Parse.Query(PAYMENT).equalTo('status', 'active').equalTo('manual', true).lessThanOrEqualTo('period_end', now).limit(200).find(MASTER);
    for (const row of rows) {
      row.set('status', 'ended'); await row.save(null, MASTER);
      const u = await new Parse.Query(Parse.User).equalTo('objectId', row.get('user_id')).first(MASTER);
      if (u && !(await isStaff(u))) await clearPlan(u, row.get('plan')); ended++;
    }
    return { ended };
  }
  if (Parse.Cloud.job) Parse.Cloud.job(P + 'OrdersSweep', async () => sweep());
  return { sweep, DAYS };
};
