'use strict';
/* Stripe webhook (Vercel). İmzayı doğrular, sonra Back4App'e yalnızca "bu aboneliği yeniden doğrula" der.
   Gerekli ortam değişkenleri (Vercel Project → Settings → Environment Variables):
     STRIPE_WEBHOOK_SECRET   whsec_...  (Stripe → Developers → Webhooks → bu uç noktanın imza sırrı)
     STRIPE_EVENT_SECRET     en az 24 karakter rastgele; Back4App Config/ortamında AYNI değer (STRIPE_EVENT_SECRET)
     AETHRION_PARSE_APP_ID, AETHRION_PARSE_REST_KEY   Back4App uygulama kimliği ve REST anahtarı
   Webhook URL: https://<alan-adı>/api/stripe-webhook   Olaylar: customer.subscription.updated/deleted,
   invoice.payment_failed/payment_succeeded, charge.refunded, charge.dispute.created */
const crypto = require('crypto');
const TOLERANCE_SECONDS = 300;
const PARSE_URL = 'https://parseapi.back4app.com/functions/aethrionStripeEvent';

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > 1048576) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function verifySignature(raw, header, secret, nowSec) {
  if (!secret || !header) return false;
  const parts = {}; String(header).split(',').forEach(kv => { const i = kv.indexOf('='); if (i > 0) (parts[kv.slice(0, i).trim()] = parts[kv.slice(0, i).trim()] || []).push(kv.slice(i + 1).trim()); });
  const t = Number((parts.t || [])[0]); const sigs = parts.v1 || [];
  if (!t || !sigs.length) return false;
  if (Math.abs((nowSec || Math.floor(Date.now() / 1000)) - t) > TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac('sha256', secret).update(t + '.').update(raw).digest('hex');
  const e = Buffer.from(expected, 'hex');
  return sigs.some(s => { try { const b = Buffer.from(s, 'hex'); return b.length === e.length && crypto.timingSafeEqual(b, e); } catch (x) { return false; } });
}
function extract(event) {
  const o = (event.data && event.data.object) || {};
  const str = v => (typeof v === 'string' ? v : (v && v.id) || '');
  const out = { eventId: event.id, type: event.type };
  if (event.type.indexOf('customer.subscription.') === 0) { out.subscriptionId = o.id; out.customerId = str(o.customer); }
  else if (event.type.indexOf('invoice.') === 0) { out.subscriptionId = str(o.subscription); out.customerId = str(o.customer); }
  else if (event.type === 'charge.refunded') { out.customerId = str(o.customer); }
  else if (event.type === 'charge.dispute.created') { out.chargeId = str(o.charge); }
  return out;
}
async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).send('Method Not Allowed'); }
  let raw; try { raw = await readRaw(req); } catch (e) { return res.status(413).send('Payload too large'); }
  if (!verifySignature(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) return res.status(400).send('Invalid signature');
  let event; try { event = JSON.parse(raw.toString('utf8')); } catch (e) { return res.status(400).send('Invalid payload'); }
  if (!event || typeof event.id !== 'string' || typeof event.type !== 'string') return res.status(400).send('Invalid event');
  const body = Object.assign(extract(event), { secret: process.env.STRIPE_EVENT_SECRET || '' });
  if (!process.env.AETHRION_PARSE_APP_ID || !process.env.AETHRION_PARSE_REST_KEY || !body.secret) return res.status(503).send('Not configured');
  try {
    const r = await fetch(PARSE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': process.env.AETHRION_PARSE_APP_ID, 'X-Parse-REST-API-Key': process.env.AETHRION_PARSE_REST_KEY }, body: JSON.stringify(body) });
    if (!r.ok) return res.status(502).send('Upstream error'); // Stripe yeniden dener
    return res.status(200).send('ok');
  } catch (e) { return res.status(502).send('Upstream unavailable'); }
}
module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
module.exports._test = { verifySignature, extract };
