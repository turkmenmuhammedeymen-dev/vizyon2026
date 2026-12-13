/* AETHRION sosyal arayüz duman testi: sahte Parse ile avatar oluşturucu, profil ve DM paneli açılır. */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<html><body><div id="navbarAvatarWrapper"><div id="navbarAvatarImg"><span id="navbarAvatarInitial">A</span></div></div></body></html>');
  await p.evaluate(() => {
    let saved = null; const me = { id: 'userAAAA1' };
    window.Parse = { User: { current: () => me }, Cloud: { run: async (n, a) => {
      if (n === 'aeSocialGetProfile') return { user: { id: a.userId || me.id, name: 'Ayşe <b>x</b>', avatar: saved, level: 'Çaylak', points: 5, badges: [], bio: '<img src=x onerror=window.__xss=1>', isSelf: !a.userId }, counts: { followers: 1, following: 2 }, isFollowing: false, followsYou: false, canMessage: true };
      if (n === 'aeSocialSaveAvatar') { saved = a.avatar; return { ok: true, avatar: a.avatar }; }
      if (n === 'aeSocialUnread') return { unread: 3 };
      if (n === 'aeSocialConversations') return { conversations: [{ id: 'c1xxxxxx', user: { id: 'userBBBB2', name: 'Mehmet', avatar: null }, lastMessage: 'Selam', unread: 1 }], unreadTotal: 1 };
      if (n === 'aeSocialMessages') return { user: { id: 'userBBBB2', name: 'Mehmet' }, messages: [{ id: 'm1', mine: false, text: '<script>window.__xss=1</script>', createdAt: new Date().toISOString() }] };
      return { users: [], ok: true };
    } } };
  });
  await p.addScriptTag({ content: fs.readFileSync(path.resolve(__dirname, '..', '..', 'aethrion-social.js'), 'utf8') });
  const t = async (f, m) => { if (!(await p.evaluate(f))) { console.log('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
  await p.evaluate(() => window.openAvatarCreator()); await p.waitForSelector('.aso-opt');
  await t(() => !!document.querySelector('.aso-pv svg'), 'avatar oluşturucu önizleme çiziyor');
  await p.click('.aso-opt:nth-child(3)'); await p.click('text=Kaydet'); await p.waitForFunction(() => !document.querySelector('.aso-ov'));
  await t(() => !!document.querySelector('#navbarAvatarImg svg'), 'navbar avatarı SVG olarak görünüyor');
  await p.evaluate(() => window.openAethrionProfile()); await p.waitForSelector('.aso-av svg');
  await t(() => !window.__xss && document.querySelector('.aso-box').textContent.includes('<img'), 'profil metni güvenle gösteriliyor');
  await p.keyboard.press('Escape'); await t(() => !document.querySelector('.aso-ov'), 'Esc ile kapanır');
  await p.evaluate(() => window.openAethrionMessages()); await p.waitForSelector('.aso-item'); await p.click('.aso-item'); await p.waitForSelector('.aso-m');
  await t(() => !window.__xss && !!document.querySelector('.aso-comp textarea'), 'DM paneli mesajı güvenle gösteriyor');
  await p.setViewportSize({ width: 380, height: 700 }); await t(() => document.querySelector('.aso-box').getBoundingClientRect().width <= 380, 'mobilde taşmıyor');
  if (errs.length) { console.log('FAIL sayfa hataları', errs); process.exitCode = 1; }
  await b.close();
})();
