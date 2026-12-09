#!/usr/bin/env node
/* AETHRION Telegram komut botu (GitHub Actions, durumsuz yoklama).
 * Yalnızca TELEGRAM_CHAT_ID sohbetinden gelen komutları işler. Ortam: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, OPS_INGEST_TOKEN, B4A_APP_ID, B4A_JS_KEY, B4A_SERVER_URL.
 * Komutlar: /durum /ac /kapat /durdur /limit N /ara ad. Secrets yoksa sessizce çıkar. */
'use strict';
var BOT = process.env.TELEGRAM_BOT_TOKEN, CHAT = String(process.env.TELEGRAM_CHAT_ID || ''), TOKEN = process.env.OPS_INGEST_TOKEN, APP = process.env.B4A_APP_ID, KEY = process.env.B4A_JS_KEY;
var SERVER = (process.env.B4A_SERVER_URL || 'https://parseapi.back4app.com').replace(/\/$/, '');
async function tg(method, body) {
  var r = await fetch('https://api.telegram.org/bot' + BOT + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  var j = await r.json().catch(function () { return {}; }); if (!j.ok) throw new Error('Telegram ' + method + ': ' + (j.description || r.status)); return j.result;
}
async function bot(command, arg) {
  var r = await fetch(SERVER + '/functions/aethrionOpsBot', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': APP, 'X-Parse-Javascript-Key': KEY }, body: JSON.stringify({ token: TOKEN, command: command, arg: arg }) });
  var j = await r.json().catch(function () { return {}; }); if (!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status)); return (j.result && j.result.text) || 'Yanıt yok.';
}
async function main() {
  if (!BOT || !CHAT || !TOKEN || !APP || !KEY) { console.log('Telegram botu atlandı: Secrets eksik.'); return; }
  var updates = await tg('getUpdates', { timeout: 0, allowed_updates: ['message'] });
  var maxId = 0, handled = 0;
  for (var i = 0; i < updates.length; i++) {
    var u = updates[i]; maxId = Math.max(maxId, u.update_id);
    var m = u.message; if (!m || !m.text || String(m.chat && m.chat.id) !== CHAT) continue;
    var parts = m.text.trim().split(/\s+/), cmd = (parts[0] || '').replace(/^\//, '').replace(/@.*$/, ''), arg = parts.slice(1).join(' ');
    if (!/^[A-Za-z]{2,12}$/.test(cmd)) continue;
    var text; try { text = await bot(cmd, arg); } catch (e) { text = 'Hata: ' + e.message; }
    await tg('sendMessage', { chat_id: CHAT, text: String(text).slice(0, 3500) }); handled++;
  }
  if (maxId) await tg('getUpdates', { offset: maxId + 1, timeout: 0 });
  console.log('Telegram: ' + updates.length + ' güncelleme, ' + handled + ' komut işlendi.');
}
main().catch(function (e) { console.error(e.message); process.exit(1); });
