/* Eski Takım sayfası: toggleTeamPage overlay'i açar, eski kimlikler var, düğmeler eski işlevlere bağlanır. */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..', '..'), b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><p>x</p></body></html>');
  await p.evaluate(() => {
    window.__c = []; window.toggleTeamPage = () => { window.location.href = '/topluluk.html'; };
    ['createTeamPage', 'joinTeamPageWithCode', 'inviteToTeamPage', 'leaveTeamPage', 'closeTeamPage', 'sendTeamPageMessage', 'openTeamMemberManagement', 'showAllTeams', 'searchTeams', 'openJarvisFromTeamPage'].forEach(n => { window[n] = () => window.__c.push(n); });
    window.loadTeamPage = async () => { window.__c.push('load'); };
  });
  await p.addScriptTag({ content: fs.readFileSync(path.join(root, 'aethrion-teampage.js'), 'utf8') });
  const ok = []; const t = (c, m) => { ok.push(c); console.log((c ? 'ok ' : 'FAIL ') + m); };
  const ids = ['teamPageInfo', 'teamPageMessages', 'teamPageMembersList', 'teamPageChangesList', 'teamPageProjects', 'teamPageInbox', 'teamPageVizyonLog', 'teamPageInviteBtn', 'teamPageLeaveBtn', 'teamPageCreateBtn', 'teamPageJoinBtn', 'teamPageCodeInput', 'teamPageInviteInput', 'teamPageBadge', 'teamPageCloseBtn', 'teamPageFounderPanel', 'teamMemberManagementBtn', 'teamPageMemberCount', 'vizyonPatrolBtn', 'vizyonSupportBtn', 'teamPageInput', 'teamPageFileInput', 'teamSearchInput', 'allTeamsList'];
  t(await p.evaluate(i => i.every(x => document.getElementById(x)), ids), 'eski kodun beklediği tüm kimlikler var');
  await p.evaluate(() => window.toggleTeamPage());
  t(await p.evaluate(() => document.getElementById('teamPage').classList.contains('open')) && await p.evaluate(() => window.__c.includes('load')), 'toggleTeamPage /topluluk yerine eski paneli açar ve loadTeamPage çağırır');
  t(p.url().indexOf('topluluk') < 0, 'sayfa yönlenmedi');
  await p.fill('#teamPageInput', 'merhaba'); await p.press('#teamPageInput', 'Enter');
  await p.click('#teamPageCreateBtn'); await p.click('#teamPageJoinBtn'); await p.click('#teamPageAllBtn');
  const c = await p.evaluate(() => window.__c);
  t(['sendTeamPageMessage', 'createTeamPage', 'joinTeamPageWithCode', 'showAllTeams'].every(x => c.includes(x)), 'düğmeler eski işlevlere bağlı');
  await p.click('#teamPageXBtn');
  t(await p.evaluate(() => !document.getElementById('teamPage').classList.contains('open')), '× ile kapanır');
  await p.setViewportSize({ width: 360, height: 700 }); await p.evaluate(() => window.toggleTeamPage());
  t(await p.evaluate(() => { const e = document.getElementById('teamPage'); return e.scrollWidth <= e.clientWidth + 1; }), '360 px yatay taşma yok');
  if (errs.length) console.log('FAIL sayfa hataları', errs);
  await b.close(); process.exit(ok.some(x => !x) || errs.length ? 1 : 0);
})();
