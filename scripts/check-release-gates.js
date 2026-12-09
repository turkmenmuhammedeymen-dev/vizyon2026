#!/usr/bin/env node
/* Static release-gate checks (no network, no secrets). Run: node scripts/check-release-gates.js */
const fs = require('fs');
const rd = f => fs.readFileSync(f, 'utf8');
const idx = rd('index.html'), panels = rd('aethrion-panels.js'), main = rd('back4app/main.js'), guard = rd('aethrion-session-guard.js'), desktop = rd('desktop-agent/aethrion_agent.py'), app = rd('app.js'), live = rd('aethrion-jarvis-live.js'), ops = rd('scripts/ops-team-runner.js');
const checks = [
  ['Login "AETHRION DESTEK" link opens support', /aethrionLoginSupportLink[^>]*openVizyonSupport/.test(idx)],
  ['Support function defined in a shipped script', fs.readdirSync('.').filter(f => f.endsWith('.js')).some(f => /openVizyonSupport/.test(rd(f)) && /function openVizyonSupport|openVizyonSupport\s*=/.test(rd(f)))],
  ['Support reply cloud function is rate limited', /getSupportReply[\s\S]{0,900}enforceRateLimitStrict/.test(main)],
  ['Pro Video Tool routed to its own overlay', /Pro Video Stüdyosu'?:\s*{\s*overlay/.test(panels)],
  ['Guest quota 25 / member 100 on server', /user \? 100 : 25/.test(main)],
  ['Guest quota 25 in session guard', /GUEST_LIMIT = 25/.test(guard)],
  ['Panel router and studio panels loaded by index.html', /aethrion-panels\.js/.test(idx) && /aethrion-studio-panels\.js/.test(idx)],
  ['SENTRIX tracker pinned, never @main', !fs.readdirSync('.').filter(f=>f.endsWith('.html')).some(f=>/SENTRIX@main/.test(rd(f)))],
  ['Safe error helper used, no raw e.message returns', /function _aeSafeMsg/.test(main) && !/error: (e|err|error)\.message/.test(main)],
  ['CSP header present', /Content-Security-Policy/.test(rd('vercel.json'))],
  ['Legacy pages use Parse 6.0.0', !fs.readdirSync('.').filter(f => f.endsWith('.html')).some(f => /parse\/5\.0\.0/.test(rd(f)))],
  ['Chat history opens individual sessions', /data-open=/.test(rd('aethrion-studio-panels.js'))],
  ['JARVIS live module and QR encoder shipped', /aethrion-jarvis-live\.js/.test(idx) && /aethrion-qr\.js/.test(idx)],
  ['Pairing cloud functions exist and are private (ACL)', ['Create','Claim','Send','Pull','Reply','Poll','Close','Status'].every(n => main.includes("'aethrionPair" + n + "'")) && /setACL\(new Parse\.ACL\(\)\)/.test(main)],
  ['Desktop login uses a stable unique Parse installation', /get_installation_id/.test(desktop) && /"installationId"\s*:\s*INSTALLATION_ID/.test(desktop) && /X-Parse-Installation-Id/.test(main) && /X-Parse-Installation-Id': desktopInstallationId/.test(main)],
  ['Invalid user sessions do not mark public backend offline', !/global\.Parse\.Cloud\.run\('getInboxItems'/.test(app) && /isInvalidSession/.test(live) && /versionWarning/.test(app)],
  ['Cloud Code and browser expect the same session-isolation build', /AETHRION_CLOUD_BUILD_ID = '2026-11-12-session-isolation'/.test(main) && /expectedBuild = '2026-11-12-session-isolation'/.test(app)],
  ['Ops Team uses current AETHRION URL and avoids duplicate scheduled work', ops.includes("process.env.SITE_URL || 'https://aethrion.dev/'") && (ops.match(/\/functions\/aethrionSuiteTick/g) || []).length === 1 && (ops.match(/api\.telegram\.org\/bot/g) || []).length === 1],
  ['Desktop agent page, cover and zip shipped', fs.existsSync('aethrion-desktop.html') && fs.existsSync('aethrion-desktop-cover.svg') && fs.existsSync('downloads/aethrion-desktop-agent.zip') && /AETHRION Masaüstü/.test(rd('aethrion-panels.js'))],
  ['Desktop agent asks local approval and restricts URLs', /def ask\(/.test(rd('desktop-agent/aethrion_agent.py')) && /Yalnızca http\/https/.test(rd('desktop-agent/aethrion_agent.py'))],
  ['Desktop device identity regression tests shipped', fs.existsSync('desktop-agent/test_installation_id.py')],
  ['JARVIS connectors panel and proxy shipped', /aethrion-connectors\.js/.test(idx) && /aethrionConnectorProxy/.test(main) && /_connAssertPublicHttps/.test(main)],
  ['Unified panel stylesheet loaded', /aethrion-panels-v8\.css/.test(idx) && fs.existsSync('aethrion-panels-v8.css')],
  ['Suite: server functions, panels, menu, PWA, tests', ['aethrionMemorySave','aethrionTemplateSave','aethrionTaskSave','aethrionApprovalDecide','aethrionMiniAppGenerate','aethrionMeetingSummarize','aethrionMcpProxy','aethrionCheckoutConfirm','aethrionAdminPolicySet','aethrionSuiteTick'].every(function(n){return fs.readFileSync('back4app/aethrion-suite.js','utf8').indexOf("'"+n+"'")!==-1;}) && /aethrion-suite\.js/.test(main) && /__aethrionSuite/.test(main) && /aethrion-suite\.js/.test(idx) && /manifest\.webmanifest/.test(idx) && fs.existsSync('sw.js') && fs.existsSync('offline.html') && fs.existsSync('icon-512.png') && /Hafıza ve Kişiselleştirme/.test(fs.readFileSync('app.js','utf8')) && fs.existsSync('tests/browser/suite-smoke.js') && fs.existsSync('aethrion-corporate-final.css') && fs.existsSync('aethrion-brand.css') && fs.existsSync('aethrion-extras.js') && fs.existsSync('back4app/aethrion-extras.js') && fs.existsSync('paylasim.html') && fs.existsSync('tests/extras-server.test.js') && /aethrion-extras\.js/.test(idx) && fs.existsSync('aethrion-pages-light.css') && fs.existsSync('aethrion-panels-light.css') && fs.existsSync('aethrion-motion.js') && /aethrion-brand\.css/.test(idx) && /aethrion-corporate-final\.css/.test(idx) && fs.existsSync('.github/workflows/aethrion-tests.yml')],
  ['Ops team: 80 workers + director, staff-only, controls, GitHub background round', (function(){var m=main.match(/var AETHRION_OPS_DEPARTMENTS = \{[\s\S]*?\n\};/);var n=m?(m[0].match(/\['[a-z0-9_]+', '/g)||[]).length:0;return n>=80;})() && /_aethrionOpsRequireStaff/.test(main) && /aethrionOpsRun/.test(main) && /aethrionOpsSetState/.test(main) && /aethrionOpsIngest/.test(main) && /aethrionOpsActivity/.test(main) && /timingSafeEqual/.test(main) && /aethrion-ops-team\.js/.test(idx) && fs.existsSync('aethrion-ops-team.js') && fs.existsSync('scripts/ops-team-runner.js') && fs.existsSync('.github/workflows/aethrion-ops-team.yml')],
  ['Connectors: natural-language actions, Gmail send, GitHub putFile with confirmation', /nlIntent/.test(rd('aethrion-connectors.js')) && /messages\/send/.test(rd('aethrion-connectors.js')) && /putFile/.test(main) && /Yazma eylemi için açık onay gerekir/.test(main)],
  ['Info pages share the corporate v9 stylesheet', ['api','dokumantasyon','blog','hakkimizda','iletisim','kariyer','legal','gizlilik'].every(function(n){var h=rd(n+'.html');return /class="ae9"/.test(h)&&/aethrion-pages-v9\.css/.test(h);})],
  ['No private key literals in front-end scripts', !fs.readdirSync('.').filter(f => f.endsWith('.js')).some(f => /sk-[A-Za-z0-9]{32,}|AIza[0-9A-Za-z_-]{35}/.test(rd(f)))]
];
let bad = 0;
for (const [n, ok] of checks) { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (!ok) bad++; }
process.exit(bad ? 1 : 0);
