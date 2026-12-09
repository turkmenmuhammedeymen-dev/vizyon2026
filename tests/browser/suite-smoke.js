#!/usr/bin/env node
/* AETHRION Suite tarayıcı duman testi (CI): statik sunucu + sahte Parse ile yeni panellerin açıldığını ve sayfa hatası olmadığını doğrular.
 * Çalıştır: node tests/browser/suite-smoke.js (playwright gerekir). Çıkış kodu 0 = başarılı. */
'use strict';
var fs = require('fs'), path = require('path'), http = require('http');
var chromium = require('playwright').chromium;
var ROOT = path.resolve(__dirname, '..', '..'), PORT = 8811;
var TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
var server = http.createServer(function (q, r) {
  var p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  var f = path.join(ROOT, p); if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
var NAMES = ['Hafıza ve Kişiselleştirme', 'Ajan Şablonları', 'Görevler ve Site İzleme', 'Bildirim ve Onay Merkezi', 'Mini Uygulama Üretici', 'Toplantı Notları', 'MCP Sunucuları', 'Plan ve Ödeme', 'Yönetim Politikası', 'Uygulamayı Yükle'];
var EXPECT = [/Hafıza açık/, /Hazır şablonlar/, /Yeni görev/, /Bildirimler/, /Uygulamanı anlat/, /Yeni toplantı/, /Sunucu/, /Paketin/, /Paket limitleri/, /Uygulamayı yükle|Uygulama olarak/];
async function main() {
  await new Promise(function (ok) { server.listen(PORT, ok); });
  var browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } }), fail = 0;
  var fake = fs.readFileSync(path.join(__dirname, 'fakeparse.js'), 'utf8');
  await ctx.addInitScript(function () {
    try { localStorage.setItem('__fake_login', JSON.stringify({ role: 'founder', isFounder: true, plan: 'pro' })); } catch (e) {}
    window.__speechRecognitionInstances = [];
    window.SpeechRecognition = window.webkitSpeechRecognition = function () {
      window.__speechRecognitionInstances.push(this);
      this.start = function () { if (this.onstart) this.onstart(); };
      this.stop = function () { if (this.onend) this.onend(); };
    };
  });
  await ctx.route('**/*', function (r) {
    var u = r.request().url();
    if (u.indexOf('parse@6') !== -1) return r.fulfill({ contentType: 'application/javascript', body: fake });
    if (u.indexOf('http://localhost:' + PORT) === 0) {
      if (/\/(index\.html)?(\?|#|$)/.test(u.replace('http://localhost:' + PORT, ''))) return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\sintegrity="[^"]*"/g, '') });
      return r.continue();
    }
    if (/\.js(\?|$)/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: '' });
    return r.abort();
  });
  var page = await ctx.newPage(), errs = []; page.on('pageerror', function (e) { errs.push(e.message); }); page.on('dialog', function (d) { d.accept('5'); });
  await page.goto('http://localhost:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(4000);
  await page.evaluate(function () {
    var lim = { memory: 50, templates: 3, tasks: 2, watches: 2, miniapps: 3, meetings: 5, mcpServers: 5, mcpCalls: 100, aiCredits: 10, taskMinMinutes: 60, watchMinMinutes: 60 }, tiers = ['guest', 'member', 'pro', 'team', 'beta', 'admin', 'founder'], def = {}; tiers.forEach(function (t) { def[t] = lim; });
    var R = { aethrionMemoryList: { items: [], limit: 50, prefs: { memoryOn: true, privacy: false, smartRoute: false, personaId: '' } }, aethrionTemplateList: { builtin: [{ id: 'a', icon: 'x', name: 'A', description: '', skills: [] }], custom: [], activeId: '', limit: 3, canCreate: true, creators: 'member' },
      aethrionTaskList: { items: [], limits: lim }, aethrionNoticeList: { unread: 0, items: [] }, aethrionMiniAppList: { limit: 3, items: [] }, aethrionMeetingList: { limit: 5, items: [] }, aethrionSuiteMe: { tier: 'pro', tierLabel: 'Pro', limits: lim, used: { ai: 0, mcp: 0 }, staff: false },
      aethrionBillingStatus: { configured: false, plans: [], free: lim }, aethrionAdminPolicyGet: { tiers: tiers, labels: { member: 'Üye', pro: 'Pro', team: 'Takım', beta: 'Beta', admin: 'Admin' }, keys: Object.keys(lim), defaults: def, effective: def, overrides: {}, templateCreators: 'member' }, aethrionAdminSuiteStats: { counts: {}, topToday: [] } };
    window.Parse.Cloud.run = function (n) { return Promise.resolve(Object.assign({ success: true }, R[n] || {})); };
  });
  for (var i = 0; i < NAMES.length; i++) {
    await page.evaluate(function (n) { return window.aethrionOpenFeature(n); }, NAMES[i]); await page.waitForTimeout(600);
    var txt = await page.evaluate(function () { var e = document.querySelector('#aePanelStage .aep-body'); return e ? e.innerText : ''; });
    var ok = EXPECT[i].test(txt); if (!ok) fail++; console.log((ok ? 'ok   ' : 'FAIL ') + NAMES[i]);
  }
  await page.evaluate(function () {
    var days = []; for (var k = 0; k < 14; k++) days.push({ day: '2026-11-' + (k + 1), min: k });
    var ser = {}; ['signups', 'aiCredits', 'payments', 'miniapps', 'kbDocs', 'shares', 'follows', 'plans'].forEach(function (x) { ser[x] = days.map(function (d, i) { return i; }); });
    var tot = {}, tr = {}; Object.keys(ser).forEach(function (x) { tot[x] = 5; tr[x] = 10; });
    var X = { aethrionKbList: { items: [], limit: 3 }, aethrionShareList: { items: [], limit: 5 }, aethrionWsList: { items: [], cap: 1 }, aethrionPlanList: { items: [], limit: 20 },
      aethrionStudyGet: { study: { goal: 20, today: 5, streak: 2, best: 3, xp: 10, quizzes: 1, totalMin: 40, days: days } }, aethrionFollowList: { items: [], limit: 2, minMinutes: 60 },
      aethrionInviteMe: { code: 'ABC12345', invited: 0, bonusNow: 0, days: 30, perInvite: 20, cap: 200, canRedeem: true, redeemed: false },
      aethrionDigest: { text: 'Günaydın özet' }, aethrionGrowth: { days: days.map(function (d) { return d.day; }), series: ser, totals: tot, trends: tr, note: 'not' }, aethrionCostGuardGet: { today: { total: 3, users: 1 }, limit: 0, autoPause: false, paused: false }, aethrionSupportList: { open: 0, items: [], canSend: false }, getAllUsers: { users: [{ id: 'u1', email: 'ali@example.com', name: 'Ali', role: 'user', plan: 'free', isBanned: false, points: 3 }, { id: 'u2', email: 'veli@example.com', name: 'Veli', role: 'beta', plan: 'pro', isBanned: true, points: 0 }] }, getBetas: {}, getActivePoll: { id: 'p1', question: 'Soru?', options: ['A', 'B'], votes: [1, 2] }, getAnnouncements: [{ id: 'a1', title: 'Başlık', content: 'İçerik', created_by: 'x' }], getBannedUsers: {}, getAdmins: {}, getModerators: { moderators: [] }, getAllTeams: {} };
    var prev = window.Parse.Cloud.run; window.Parse.Cloud.run = function (n, p) { return X[n] ? Promise.resolve(Object.assign({ success: true }, X[n])) : prev(n, p); };
  });
  var XN = [['Bilgi Bankası ve Belge Sohbeti', /Belge ekle/], ['Paylaşımlarım', /Yeni paylaşım/], ['Ortak Çalışma Alanı', /Çalışma alanların/], ['Sesli Not ve Planlar', /Notunu söyle/], ['Dil Koçu ve Çalışma Takibi', /Mini sınav/], ['Takip Kuralları', /Yeni takip/], ['E-posta Asistanı', /E-postayı yapıştır/], ['Sunum Üretici', /Sunum konusu/], ['Hızlı Sor ve Eklenti', /Tarayıcı eklentisi/], ['Davet ve Bonus Kredi', /ABC12345/], ['Yönetici Özeti', /Maliyet bekçisi/], ['Destek Gelen Kutusu', /mesaj yok/], ['Kötüye Kullanım Tarayıcısı', /Taramayı çalıştır/], ['Sürüm Notu Yazıcısı', /Sürüm notunu yaz/], ['Kullanıcı Yönetimi', /toplam kullanıcı/], ['Anket Yönetimi', /Aktif anket/], ['Duyuru Yönetimi', /Yeni duyuru/]];
  for (var j = 0; j < XN.length; j++) {
    await page.evaluate(function (n) { return window.aethrionOpenFeature(n); }, XN[j][0]); await page.waitForTimeout(600);
    var tx = await page.evaluate(function () { var e = document.querySelector('#aePanelStage .aep-body'); return e ? e.innerText : ''; });
    var ok2 = XN[j][1].test(tx); if (!ok2) fail++; console.log((ok2 ? 'ok   ' : 'FAIL ') + XN[j][0]);
  }
  await page.evaluate(function () { return window.aethrionOpenFeature('Kullanıcı Yönetimi'); }); await page.waitForTimeout(500);
  var tabs = await page.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#aePanelStage [data-tab]'), function (e) { return e.getAttribute('data-tab'); }); });
  for (var ti = 0; ti < tabs.length; ti++) {
    await page.evaluate(function (t) { document.querySelector('#aePanelStage [data-tab="' + t + '"]').click(); }, tabs[ti]); await page.waitForTimeout(300);
    var tt = await page.evaluate(function () { return document.querySelector('#aePanelStage .aep-body').innerText; });
    var okT = tt.length > 40 && !/Açılamadı/.test(tt); if (!okT) fail++; console.log((okT ? 'ok   ' : 'FAIL ') + 'Kullanıcı Yönetimi sekmesi: ' + tabs[ti]);
  }
  await page.evaluate(function () { window.openVoiceChatFullscreen(); });
  var voiceOverlay = await page.evaluate(function () {
    var panel = document.getElementById('aaVoiceFullscreen');
    return !!panel && panel.getAttribute('aria-hidden') === 'false';
  });
  if (!voiceOverlay) fail++;
  console.log((voiceOverlay ? 'ok   ' : 'FAIL ') + 'voice chat uses the current fullscreen DOM');

  await page.evaluate(function () {
    window.startVoiceChatRecognition();
    var recognition = window.__speechRecognitionInstances[window.__speechRecognitionInstances.length - 1];
    recognition.onresult({
      resultIndex: 0,
      results: [{ 0: { transcript: '<img src=x onerror=alert(1)>' }, isFinal: true, length: 1 }]
    });
  });
  await page.waitForTimeout(100);
  var voiceSafe = await page.evaluate(function () {
    var transcript = document.getElementById('aaVoiceTranscript');
    return !!transcript && transcript.querySelector('img') === null && transcript.innerHTML.indexOf('&lt;img') !== -1;
  });
  if (!voiceSafe) fail++;
  console.log((voiceSafe ? 'ok   ' : 'FAIL ') + 'voice transcript targets current DOM and escapes recognized HTML');

  var jarvisState = await page.evaluate(function () {
    var before = window.__speechRecognitionInstances.length;
    window.jarvisActive = true;
    window.jarvisWakeWordEnabled = true;
    window.jarvisListening = false;
    window.jarvisAwaitingCommand = false;
    window.startJarvisWakeWordListening();
    var wake = window.jarvisRecognition;
    if (!wake) return { before: before, unavailable: true };
    wake.onresult({
      resultIndex: 0,
      results: [{ 0: { transcript: 'Jarvis' }, isFinal: true, length: 1 }]
    });
    wake.onend();
    return { before: before, wakeCount: window.__speechRecognitionInstances.length };
  });
  await page.waitForTimeout(400);
  var jarvisHandoff = await page.evaluate(function (state) {
    return !state.unavailable &&
      state.wakeCount === state.before + 1 &&
      window.__speechRecognitionInstances.length === state.before + 2 &&
      window.jarvisListening === true;
  }, jarvisState);
  if (!jarvisHandoff) fail++;
  console.log((jarvisHandoff ? 'ok   ' : 'FAIL ') + 'Jarvis wake word hands off without restarting wake recognition');
  if (errs.length) { fail++; console.log('Sayfa hataları:', errs.slice(0, 5)); }
  await browser.close(); server.close();
  if (fail) { console.error(fail + ' kontrol başarısız'); process.exit(1); }
  console.log('Tarayıcı duman testi geçti.'); process.exit(0);
}
main().catch(function (e) { console.error(e); process.exit(1); });
