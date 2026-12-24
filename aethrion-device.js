/* AETHRION cihaz algılama: siteye girer girmez cihaz türü (mobil/tablet/PC/hafif PC), işletim sistemi + sürüm + 32/64 bit tespit edilir.
 * <html> üzerine data-os, data-os-ver, data-bits, data-device, data-perf yazar; eski/zayıf cihazlarda (Win7/8, XP, düşük RAM/çekirdek, eski tarayıcı)
 * yalnızca GRAFİK yükü (blur, animasyon, geçiş) kapatılır — özellikler aynen çalışır. Win10/11, Mac, mobil: mevcut görünüm değişmez.
 * Gizlilik: hiçbir şey sunucuya gönderilmez; yalnızca bu sayfada kullanılır. Sınır: tarayıcılar Pardus/dağıtım adını bildirmez → «Linux» olarak görünür. */
(function (w, d) {
  'use strict';
  if (w.AethrionDevice) return;
  var nav = w.navigator || {}, ua = String(nav.userAgent || ''), uad = nav.userAgentData || null;
  function detect() {
    var i = { os: 'unknown', osVer: '', bits: '', device: 'desktop', perf: 'normal', browser: '', browserMajor: 0, distro: '', touch: (nav.maxTouchPoints || 0) > 1 }, m;
    if (/Windows NT/i.test(ua)) {
      i.os = 'windows'; m = /Windows NT (\d+)\.(\d+)/.exec(ua); var nt = m ? m[1] + '.' + m[2] : '';
      i.osVer = { '5.1': 'xp', '5.2': 'xp', '6.0': 'vista', '6.1': '7', '6.2': '8', '6.3': '8.1', '10.0': '10' }[nt] || (nt ? 'nt' + nt : '');
      var ua64 = /WOW64|Win64|x64|amd64|ARM64/i.test(ua);
      var ua32 = /Win32|x86|i[3-6]86/i.test(ua);
      i.bits = ua64 ? '64' : (ua32 ? '32' : '32'); // UA 64-bit işareti taşımıyorsa güvenli varsayılan: 32-bit paket.
    } else if (/Android/i.test(ua)) { i.os = 'android'; m = /Android (\d+)/.exec(ua); i.osVer = m ? m[1] : ''; }
    else if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && i.touch)) { i.os = 'ios'; m = /OS (\d+)[_.]/.exec(ua); i.osVer = m ? m[1] : ''; }
    else if (/CrOS/i.test(ua)) i.os = 'chromeos';
    else if (/Mac OS X|Macintosh/i.test(ua)) { i.os = 'mac'; m = /Mac OS X (\d+)[_.](\d+)/.exec(ua); i.osVer = m ? m[1] + '.' + m[2] : ''; }
    else if (/Linux|X11/i.test(ua)) { i.os = 'linux'; if (/Pardus/i.test(ua)) i.distro = 'pardus'; else if (/Ubuntu/i.test(ua)) i.distro = 'ubuntu'; else if (/Fedora/i.test(ua)) i.distro = 'fedora'; else if (/Debian/i.test(ua)) i.distro = 'debian'; if (/x86_64|amd64/i.test(ua)) i.bits = '64'; else if (/i[3-6]86/.test(ua)) i.bits = '32'; }
    if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && i.touch) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || /Tablet/i.test(ua)) i.device = 'tablet';
    else if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) i.device = 'mobile';
    if (i.os === 'android' && i.device === 'desktop') i.device = 'mobile';
    m = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(ua); if (m) { i.browser = { Edg: 'edge', OPR: 'opera', Firefox: 'firefox', Chrome: 'chrome', Version: 'safari' }[m[1]]; i.browserMajor = Number(m[2]) || 0; }
    var mem = nav.deviceMemory || 0, cores = nav.hardwareConcurrency || 0, sw = (w.screen && w.screen.width) || 0;
    var old = (i.os === 'windows' && /^(xp|vista|7|8|8\.1)$/.test(i.osVer)) || (i.browser === 'chrome' && i.browserMajor && i.browserMajor < 100) || (i.browser === 'firefox' && i.browserMajor && i.browserMajor < 100);
    var weak = (mem && mem <= 2) || (cores && cores <= 2);
    if (old) i.perf = 'lite'; else if (weak) i.perf = 'lite';
    else if (i.device === 'desktop' && ((mem && mem <= 4 && cores && cores <= 4) || (sw && sw <= 1366 && cores && cores <= 4))) i.perf = 'light'; /* mini PC / hafif dizüstü: animasyon azaltılmaz, yalnızca ağır blur kısılır */
    i.legacy = !!old; i.lite = i.perf === 'lite';
    return i;
  }
  var info = detect();
  function apply(x) {
    var r = d.documentElement; if (!r) return;
    r.setAttribute('data-os', x.os); r.setAttribute('data-os-ver', x.osVer || ''); r.setAttribute('data-bits', x.bits || ''); r.setAttribute('data-device', x.device); r.setAttribute('data-perf', x.perf);
    if (x.distro) r.setAttribute('data-distro', x.distro);
    r.classList.toggle('ae-lite', x.perf === 'lite'); r.classList.toggle('ae-light', x.perf === 'light');
  }
  var st = d.createElement('style'); st.setAttribute('data-aethrion-device', '');
  st.textContent = 'html.ae-lite *,html.ae-lite *::before,html.ae-lite *::after{animation:none!important;transition:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;scroll-behavior:auto!important;text-shadow:none!important}' +
    'html.ae-lite{--ae-shadow:none}html.ae-lite [style*="blur("],html.ae-lite .glass{filter:none!important}html.ae-lite *{box-shadow:none!important;background-attachment:scroll!important}' +
    'html.ae-lite canvas.aurora,html.ae-lite .aurora,html.ae-lite .bg-orb,html.ae-lite .ae-orb{display:none!important}' +
    'html.ae-light *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}';
  (d.head || d.documentElement).appendChild(st);
  apply(info);
  /* Windows 10 ↔ 11 ve gerçek bit sayısı yalnızca Client Hints ile bilinir (zaman uyumsuz) */
  if (uad && uad.getHighEntropyValues) {
    uad.getHighEntropyValues(['platformVersion', 'architecture', 'bitness']).then(function (h) {
      if (info.os === 'windows' && h.platformVersion && info.osVer === '10') { var maj = parseInt(String(h.platformVersion).split('.')[0], 10); if (maj >= 13) info.osVer = '11'; }
      if (h.bitness) info.bits = h.bitness === '64' ? '64' : '32';
      apply(info); try { w.dispatchEvent(new CustomEvent('aethrion:device', { detail: info })); } catch (_) {}
    }, function () {});
  }
  /* Masaüstü ajanı sürümü: hangi indirme etiketi bu cihaza uygun? (mobilde: telefon uygulaması/Kumanda) */
  function recommend(x) {
    x = x || info;
    if (x.device !== 'desktop') return 'phone';
    if (x.os === 'windows') { var old = /^(xp|vista|7|8|8\.1)$/.test(x.osVer); return old ? (x.bits === '32' ? 'Windows7-32' : 'Windows7') : (x.bits === '32' ? 'Windows32' : 'Windows'); }
    if (x.os === 'mac') return 'Mac';
    if (x.os === 'linux') return x.distro === 'pardus' ? 'Pardus' : 'Linux';
    return 'Windows';
  }
  w.AethrionDevice = { info: function () { return info; }, detect: detect, recommend: recommend, apply: apply };
})(window, document);
