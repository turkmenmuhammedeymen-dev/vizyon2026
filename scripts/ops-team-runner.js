#!/usr/bin/env node
/* AETHRION Operasyon Ekibi — GitHub arka plan turu.
 * Gerçek denetimler yapar (sözdizimi, kırık bağlantı, dosya bütünlüğü, SRI, sürüm kapısı, canlı site erişimi)
 * ve her bulguyu ilgili çalışana atar. İsteğe bağlı olarak sonucu Back4App aethrionOpsIngest fonksiyonuna iletir.
 * Ortam: SITE_URL (varsayılan https://vizyon2026.vercel.app/), OPS_INGEST_TOKEN, B4A_APP_ID, B4A_JS_KEY, B4A_SERVER_URL.
 * Çıktı: ops-reports/latest.json */
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var ROOT = process.cwd(), T0 = Date.now(), findings = [];
var SITE = (process.env.SITE_URL || 'https://vizyon2026.vercel.app/').replace(/\/?$/, '/');
var SKIP = /^(\.git|node_modules|yedek|eski dosyalar|downloads|docs|\.github|ops-reports|desktop-agent)(\/|$)/;

function add(workerId, level, title, detail) { findings.push({ workerId: workerId, level: level, title: String(title).slice(0, 160), detail: String(detail || '').slice(0, 600) }); }
function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    var rel = path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join('/');
    if (SKIP.test(rel)) return;
    if (e.isDirectory()) walk(path.join(dir, e.name), out); else out.push(rel);
  });
  return out;
}
var files = walk(ROOT, []);

/* 1) Sözdizimi */
(function () {
  var js = files.filter(function (f) { return /\.js$/.test(f) && f !== 'middleware.js'; }), bad = 0;
  js.forEach(function (f) {
    var r = cp.spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status !== 0) { bad++; add('gh_syntax_guard', 'fail', 'Sözdizimi hatası: ' + f, (r.stderr || '').split('\n').slice(0, 4).join(' ')); }
  });
  if (!bad) add('gh_syntax_guard', 'ok', js.length + ' JavaScript dosyası derlendi, hata yok');
})();

/* 2) Kırık yerel bağlantılar + SRI */
(function () {
  var html = files.filter(function (f) { return /\.html$/.test(f); }), broken = 0, noSri = [];
  html.forEach(function (f) {
    var src = fs.readFileSync(f, 'utf8'), dir = path.dirname(f), m, re = /<(script|link|img|source|video|audio|iframe)\b[^>]*?\b(src|href)\s*=\s*"([^"]+)"[^>]*>/gi;
    while ((m = re.exec(src))) {
      var tag = m[1].toLowerCase(), url = m[3].trim(), whole = m[0];
      if (/^(https?:)?\/\//i.test(url)) {
        if (tag === 'script' && /^https?:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com|code\.jquery\.com)/i.test(url) && !/\bintegrity\s*=/.test(whole)) noSri.push(f + ' → ' + url.slice(0, 80));
        continue;
      }
      if (/^(#|mailto:|tel:|data:|javascript:|blob:)/i.test(url) || /\$\{|\{\{|['+"\s]/.test(url)) continue;
      if (tag === 'link' && !/rel\s*=\s*"(stylesheet|icon|manifest|preload|shortcut icon|apple-touch-icon)/i.test(whole)) continue;
      var clean = url.split('#')[0].split('?')[0]; if (!clean) continue;
      var target = clean.charAt(0) === '/' ? path.join(ROOT, clean) : path.join(ROOT, dir, decodeURIComponent(clean));
      if (clean.slice(-1) === '/' ) continue;
      if (!fs.existsSync(target)) { broken++; add('gh_link_checker', (tag === 'script' || tag === 'link') ? 'fail' : 'warn', 'Kırık bağlantı: ' + url, f + ' içinde <' + tag + '> dosyası bulunamadı'); }
    }
  });
  if (!broken) add('gh_link_checker', 'ok', html.length + ' HTML dosyasında kırık yerel bağlantı yok');
  if (noSri.length) add('gh_sri_keeper', 'warn', noSri.length + ' dış betikte SRI yok', noSri.slice(0, 3).join(' | '));
  else add('gh_sri_keeper', 'ok', 'Dış betiklerin hepsinde SRI var');
})();

/* 3) Dosya bütünlüğü */
(function () {
  var issues = 0;
  files.forEach(function (f) {
    var st = fs.statSync(f);
    if (st.size === 0 && !/(^|\/)\.[^/]*$|\.(txt|gitkeep)$/.test(f)) { issues++; add('gh_asset_auditor', 'warn', 'Boş dosya: ' + f, ''); }
    else if (st.size > 8 * 1024 * 1024) { issues++; add('gh_asset_auditor', 'warn', 'Çok büyük dosya: ' + f, (st.size / 1048576).toFixed(1) + ' MB'); }
  });
  if (!issues) add('gh_asset_auditor', 'ok', files.length + ' dosya tarandı: boş veya aşırı büyük dosya yok');
})();

/* 4) Sürüm kapısı + Cloud Code sürüm uyumu */
(function () {
  var r = cp.spawnSync(process.execPath, ['scripts/check-release-gates.js'], { encoding: 'utf8' });
  if (r.status === 0) add('gh_release_gatekeeper', 'ok', 'Sürüm kapısı kontrolleri geçti');
  else add('gh_release_gatekeeper', 'fail', 'Sürüm kapısı başarısız', ((r.stdout || '') + (r.stderr || '')).split('\n').filter(function (l) { return /fail|✗|hata|FAIL/i.test(l); }).slice(0, 4).join(' | ') || 'Ayrıntı için Actions günlüğüne bakın');
  try {
    var app = fs.readFileSync('app.js', 'utf8'), main = fs.readFileSync('back4app/main.js', 'utf8');
    var a = (app.match(/expectedBuild\s*=\s*'([^']+)'/) || [])[1], b = (main.match(/AETHRION_CLOUD_BUILD_ID\s*=\s*'([^']+)'/) || [])[1];
    if (a && b && a === b) add('gh_release_gatekeeper', 'ok', 'Cloud Code sürümü uyumlu: ' + a);
    else add('gh_release_gatekeeper', 'fail', 'Cloud Code sürümü uyumsuz', 'app.js: ' + a + ' · main.js: ' + b);
  } catch (e) { add('gh_release_gatekeeper', 'warn', 'Sürüm uyumu okunamadı', e.message); }
})();

/* 5) Canlı site */
async function probeSite() {
  var pages = ['index.html', 'api.html', 'dokumantasyon.html', 'blog.html', 'hakkimizda.html', 'iletisim.html', 'aethrion-desktop.html', 'aethrion-status.html'], down = 0, slow = 0;
  for (var i = 0; i < pages.length; i++) {
    var t = Date.now();
    try {
      var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 15000);
      var r = await fetch(SITE + pages[i], { signal: ctl.signal, redirect: 'follow' }); clearTimeout(to);
      try { await r.arrayBuffer(); } catch (_) { /* gövde tüketilmeli */ }
      var ms = Date.now() - t;
      if (r.status >= 400) { down++; add('gh_uptime_watch', 'fail', pages[i] + ' erişilemiyor (HTTP ' + r.status + ')', SITE + pages[i]); }
      else if (ms > 3000) { slow++; add('gh_uptime_watch', 'warn', pages[i] + ' yavaş: ' + ms + ' ms', ''); }
    } catch (e) { down++; add('gh_uptime_watch', 'fail', pages[i] + ' açılamadı', String(e && e.message || e)); }
  }
  if (!down && !slow) add('gh_uptime_watch', 'ok', pages.length + ' sayfa canlı ve hızlı (' + SITE + ')');
}

async function main() {
  await probeSite();
  var secs = ((Date.now() - T0) / 1000).toFixed(1);
  var sum = { fail: findings.filter(function (f) { return f.level === 'fail'; }).length, warn: findings.filter(function (f) { return f.level === 'warn'; }).length };
  add('gh_actions_runner', sum.fail ? 'warn' : 'ok', 'Tur ' + secs + ' sn sürdü: ' + sum.fail + ' hata, ' + sum.warn + ' uyarı', 'Run ' + (process.env.GITHUB_RUN_ID || 'yerel'));
  var report = { source: 'github-actions', runId: process.env.GITHUB_RUN_ID || 'local', commit: process.env.GITHUB_SHA || '', checkedAt: new Date().toISOString(), findings: findings };
  var posted = false;
  var token = process.env.OPS_INGEST_TOKEN, app = process.env.B4A_APP_ID, key = process.env.B4A_JS_KEY, server = (process.env.B4A_SERVER_URL || 'https://parseapi.back4app.com').replace(/\/$/, '');
  if (token && app && key) {
    try {
      var r = await fetch(server + '/functions/aethrionOpsIngest', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': app, 'X-Parse-Javascript-Key': key }, body: JSON.stringify({ token: token, report: Object.assign({}, report, { findings: report.findings.concat([]) }) }) });
      posted = r.ok; if (!r.ok) console.error('Ingest HTTP ' + r.status + ': ' + (await r.text()).slice(0, 200));
    } catch (e) { console.error('Ingest hatası: ' + e.message); }
  }
  report.findings.push({ workerId: 'gh_report_clerk', level: posted ? 'ok' : 'warn', title: posted ? 'Rapor sunucuya işlendi' : 'Rapor sunucuya gönderilemedi', detail: posted ? '' : 'Secrets (OPS_INGEST_TOKEN, B4A_APP_ID, B4A_JS_KEY) eksik veya sunucu reddetti; rapor yalnızca Actions artifact olarak kaydedildi.' });
  if (posted) {
    try { await fetch(server + '/functions/aethrionOpsIngest', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': app, 'X-Parse-Javascript-Key': key }, body: JSON.stringify({ token: token, report: { source: 'github-actions', runId: report.runId, commit: report.commit, checkedAt: new Date().toISOString(), findings: [report.findings[report.findings.length - 1]] } }) }); } catch (e) { /* yazman bildirimi isteğe bağlı */ }
  }
  /* Kullanıcı görevleri + abonelik senkronu (sunucu aethrionSuiteTick) */
  if (token && app && key) {
    try {
      var tk = await fetch(server + '/functions/aethrionSuiteTick', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': app, 'X-Parse-Javascript-Key': key }, body: JSON.stringify({ token: token }) });
      var tkj = await tk.json().catch(function () { return {}; });
      console.log('Suite tick: ' + (tk.ok ? JSON.stringify(tkj.result || {}).slice(0, 200) : 'HTTP ' + tk.status));
    } catch (e) { console.error('Suite tick hatası: ' + e.message); }
  }
  /* Telegram uyarısı: yalnızca hata varsa */
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID && sum.fail > 0) {
    try {
      var lines = findings.filter(function (f) { return f.level === 'fail'; }).slice(0, 8).map(function (f) { return '• ' + f.title; });
      await fetch('https://api.telegram.org/bot' + process.env.TELEGRAM_BOT_TOKEN + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: 'AETHRION operasyon turu: ' + sum.fail + ' hata\n' + lines.join('\n') }) });
    } catch (e) { console.error('Telegram uyarısı gönderilemedi: ' + e.message); }
  }
  /* Kullanıcı görevleri, site izleme ve abonelik senkronu (sunucu tarafında vadesi gelenleri çalıştırır). */
  if (token && app && key) {
    try {
      var tk = await fetch(server + '/functions/aethrionSuiteTick', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Parse-Application-Id': app, 'X-Parse-Javascript-Key': key }, body: JSON.stringify({ token: token }) });
      var tj = await tk.json().catch(function () { return {}; });
      console.log('Suite tick: ' + (tk.ok ? JSON.stringify(tj.result || {}).slice(0, 200) : 'HTTP ' + tk.status));
    } catch (e) { console.error('Suite tick hatası: ' + e.message); }
  }
  /* Telegram uyarısı: yalnızca hata varsa ve secrets tanımlıysa. */
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID && sum.fail > 0) {
    try {
      var lines = findings.filter(function (f) { return f.level === 'fail'; }).slice(0, 8).map(function (f) { return '• ' + f.title; }).join('\n');
      await fetch('https://api.telegram.org/bot' + process.env.TELEGRAM_BOT_TOKEN + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: '🚨 AETHRION: ' + sum.fail + ' hata bulundu\n' + lines }) });
    } catch (e) { console.error('Telegram uyarısı gönderilemedi.'); }
  }
  fs.mkdirSync('ops-reports', { recursive: true });
  fs.writeFileSync('ops-reports/latest.json', JSON.stringify(report, null, 2));
  console.log('Operasyon turu bitti: ' + sum.fail + ' hata, ' + sum.warn + ' uyarı, ' + findings.length + ' bulgu · rapor ' + (posted ? 'sunucuya işlendi' : 'yalnızca dosyada'));
  findings.filter(function (f) { return f.level !== 'ok'; }).slice(0, 30).forEach(function (f) { console.log(' [' + f.level + '] ' + f.workerId + ': ' + f.title); });
  process.exit(0);
}
main().catch(function (e) { console.error(e); process.exit(1); });
