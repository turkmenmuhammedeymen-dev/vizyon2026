/* AETHRION Sosyal: avatar oluşturucu, profil, takip, kişi bul ve özel mesajlaşma (DM).
   Sunucu: back4app/aethrion-social.js (aeSocial* bulut işlevleri). Bu dosya yalnızca arayüzdür; yetki ve doğrulama sunucudadır.
   Kullanıcı metni asla innerHTML'e yazılmaz (textContent); avatar SVG'si yalnızca doğrulanmış tamsayılardan üretilir. */
(function (w, d) {
  'use strict';
  if (w.__aethrionSocialLoaded) return; w.__aethrionSocialLoaded = true;

  /* ===================== AVATAR ===================== */
  var SPEC = { bg: 8, skin: 6, face: 3, hairStyle: 9, hairColor: 8, eyes: 6, brows: 4, mouth: 6, beard: 4, outfit: 5, outfitColor: 8, accessory: 6, blush: 2 };
  var PAL = {
    bg: ['#008a79', '#008458', '#1ca69a', '#eea233', '#d93542', '#26a156', '#274741', '#f17a2f'],
    skin: ['#fce3cf', '#f5caa3', '#dfa778', '#c58740', '#8c5622', '#5c3a20'],
    hair: ['#031613', '#452f1e', '#8a5b2a', '#d4a017', '#c1440e', '#97a7a3', '#deeae7', '#009d89'],
    outfit: ['#00705f', '#008a50', '#199472', '#d27c26', '#dc2626', '#041d17', '#deeae7', '#da3a45']
  };
  var LABEL = {
    face: ['Oval', 'Yuvarlak', 'Köşeli'], hairStyle: ['Kel', 'Kısa', 'Kazıtılmış', 'Uzun', 'Topuz', 'Kıvırcık', 'Yandan', 'Mohikan', 'At kuyruğu'],
    eyes: ['Yuvarlak', 'Büyük', 'Mutlu', 'Uykulu', 'Kirpikli', 'Göz kırpan'], brows: ['Yok', 'Düz', 'Kavisli', 'Kalın'], mouth: ['Gülümseme', 'Dişli gülüş', 'Düz', 'Şaşkın', 'Yan gülüş', 'Dil çıkaran'],
    beard: ['Yok', 'Kirli sakal', 'Keçi sakal', 'Gür sakal'], outfit: ['Tişört', 'Kapüşonlu', 'Takım elbise', 'Balıkçı yaka', 'Ceket'], accessory: ['Yok', 'Gözlük', 'Güneş gözlüğü', 'Şapka', 'Kulaklık', 'Küpe'], blush: ['Yok', 'Allık']
  };
  function clampCfg(c) {
    var o = { v: 1 }; c = c || {};
    Object.keys(SPEC).forEach(function (k) { var n = Number(c[k]); o[k] = (isFinite(n) && n >= 0 && n < SPEC[k]) ? Math.floor(n) : 0; });
    return o;
  }
  function hashOf(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function defaultFor(seed) {
    var h = hashOf(seed), o = { v: 1 }, keys = Object.keys(SPEC);
    keys.forEach(function (k, i) { o[k] = (h >>> (i % 24)) % SPEC[k]; h = Math.imul(h ^ (i + 7), 2654435761) >>> 0; });
    o.accessory = o.accessory % 3 === 0 ? o.accessory : 0; o.beard = o.beard === 3 ? 0 : o.beard; return clampCfg(o);
  }
  function randomCfg() { var o = { v: 1 }; Object.keys(SPEC).forEach(function (k) { o[k] = Math.floor(Math.random() * SPEC[k]); }); return clampCfg(o); }
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.max(0, Math.min(255, Math.round(x * f))); } return '#' + [m(r), m(g), m(b)].map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  function svg(cfg, size) {
    var c = clampCfg(cfg), s = Number(size) || 64, skin = PAL.skin[c.skin], skinD = shade(skin, 0.86), hair = PAL.hair[c.hairColor], out = PAL.outfit[c.outfitColor], bg = PAL.bg[c.bg];
    var P = [];
    P.push('<defs><clipPath id="aoc"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#aoc)">');
    P.push('<rect width="120" height="120" fill="' + bg + '"/><circle cx="92" cy="26" r="30" fill="#fff" opacity=".09"/>');
    /* saç (arka katman) */
    if (c.hairStyle === 3) P.push('<path d="M28 58 C24 100 30 108 40 108 L80 108 C90 108 96 100 92 58 C92 30 76 22 60 22 C44 22 28 30 28 58Z" fill="' + hair + '"/>');
    if (c.hairStyle === 8) P.push('<path d="M86 44 C108 50 108 84 92 98 C100 78 96 62 84 56Z" fill="' + hair + '"/>');
    if (c.hairStyle === 4) P.push('<circle cx="60" cy="16" r="12" fill="' + hair + '"/>');
    /* gövde */
    var shirt = '<path d="M8 124 C10 98 32 90 60 90 C88 90 110 98 112 124Z" fill="' + out + '"/>';
    P.push('<rect x="51" y="78" width="18" height="18" rx="6" fill="' + skinD + '"/>');
    P.push(shirt);
    if (c.outfit === 0) P.push('<path d="M46 90 C52 100 68 100 74 90" fill="none" stroke="' + shade(out, 0.7) + '" stroke-width="3"/>');
    if (c.outfit === 1) P.push('<path d="M34 94 C44 106 76 106 86 94 C80 90 70 92 60 92 C50 92 40 90 34 94Z" fill="' + shade(out, 0.8) + '"/><path d="M52 98 L52 114 M68 98 L68 114" stroke="#fff" stroke-width="2" opacity=".7"/>');
    if (c.outfit === 2) P.push('<path d="M46 90 L60 112 L74 90Z" fill="#f1fdfa"/><path d="M57 96 L63 96 L65 118 L60 122 L55 118Z" fill="#b91c1c"/><path d="M46 90 L60 104 L50 120 L30 108Z M74 90 L60 104 L70 120 L90 108Z" fill="' + shade(out, 0.8) + '"/>');
    if (c.outfit === 3) P.push('<rect x="46" y="82" width="28" height="14" rx="6" fill="' + shade(out, 1.12) + '"/>');
    if (c.outfit === 4) P.push('<path d="M60 92 L44 124 M60 92 L76 124" stroke="' + shade(out, 0.7) + '" stroke-width="3" fill="none"/><path d="M60 92 L46 100 L54 112Z M60 92 L74 100 L66 112Z" fill="' + shade(out, 0.85) + '"/>');
    /* kulak + yüz */
    P.push('<circle cx="33" cy="60" r="6" fill="' + skinD + '"/><circle cx="87" cy="60" r="6" fill="' + skinD + '"/>');
    if (c.face === 0) P.push('<ellipse cx="60" cy="58" rx="26" ry="30" fill="' + skin + '"/>');
    if (c.face === 1) P.push('<circle cx="60" cy="58" r="28" fill="' + skin + '"/>');
    if (c.face === 2) P.push('<rect x="33" y="30" width="54" height="60" rx="20" fill="' + skin + '"/>');
    if (c.blush === 1) P.push('<ellipse cx="44" cy="68" rx="6" ry="3.5" fill="#ec4e55" opacity=".28"/><ellipse cx="76" cy="68" rx="6" ry="3.5" fill="#ec4e55" opacity=".28"/>');
    /* sakal */
    if (c.beard === 1) P.push('<path d="M36 66 C40 88 80 88 84 66 C76 78 44 78 36 66Z" fill="' + hair + '" opacity=".38"/>');
    if (c.beard === 2) P.push('<path d="M52 78 C54 90 66 90 68 78 C64 82 56 82 52 78Z" fill="' + hair + '"/>');
    if (c.beard === 3) P.push('<path d="M34 62 C34 96 86 96 86 62 C80 80 64 78 60 78 C56 78 40 80 34 62Z" fill="' + hair + '"/>');
    /* ağız */
    var mx = 60, my = 76;
    if (c.mouth === 0) P.push('<path d="M50 ' + my + ' Q60 86 70 ' + my + '" fill="none" stroke="#7f1d1d" stroke-width="2.6" stroke-linecap="round"/>');
    if (c.mouth === 1) P.push('<path d="M48 74 Q60 90 72 74Z" fill="#7f1d1d"/><path d="M50 74.6 Q60 80 70 74.6Z" fill="#fff"/>');
    if (c.mouth === 2) P.push('<path d="M52 77 L68 77" stroke="#7f1d1d" stroke-width="2.6" stroke-linecap="round"/>');
    if (c.mouth === 3) P.push('<ellipse cx="' + mx + '" cy="78" rx="5" ry="6" fill="#7f1d1d"/>');
    if (c.mouth === 4) P.push('<path d="M52 78 Q62 80 70 72" fill="none" stroke="#7f1d1d" stroke-width="2.6" stroke-linecap="round"/>');
    if (c.mouth === 5) P.push('<path d="M48 74 Q60 88 72 74Z" fill="#7f1d1d"/><path d="M55 80 Q60 90 65 80Z" fill="#f57978"/>');
    /* gözler */
    var L = 47, R = 73, ey = 56;
    [L, R].forEach(function (x, i) {
      if (c.eyes === 0) P.push('<circle cx="' + x + '" cy="' + ey + '" r="3.4" fill="#051d18"/>');
      if (c.eyes === 1) P.push('<ellipse cx="' + x + '" cy="' + ey + '" rx="5.6" ry="6" fill="#fff"/><circle cx="' + x + '" cy="' + (ey + 0.6) + '" r="3.2" fill="#051d18"/><circle cx="' + (x + 1) + '" cy="' + (ey - 1) + '" r="1" fill="#fff"/>');
      if (c.eyes === 2) P.push('<path d="M' + (x - 5) + ' ' + (ey + 2) + ' Q' + x + ' ' + (ey - 5) + ' ' + (x + 5) + ' ' + (ey + 2) + '" fill="none" stroke="#051d18" stroke-width="2.6" stroke-linecap="round"/>');
      if (c.eyes === 3) P.push('<path d="M' + (x - 5) + ' ' + ey + ' L' + (x + 5) + ' ' + ey + '" stroke="#051d18" stroke-width="2.8" stroke-linecap="round"/>');
      if (c.eyes === 4) P.push('<circle cx="' + x + '" cy="' + ey + '" r="3.4" fill="#051d18"/><path d="M' + (x - 5) + ' ' + (ey - 3) + ' L' + (x - 7) + ' ' + (ey - 6) + ' M' + (x + 5) + ' ' + (ey - 3) + ' L' + (x + 7) + ' ' + (ey - 6) + ' M' + x + ' ' + (ey - 5) + ' L' + x + ' ' + (ey - 8) + '" stroke="#051d18" stroke-width="1.6" stroke-linecap="round"/>');
      if (c.eyes === 5) P.push(i === 0 ? '<circle cx="' + x + '" cy="' + ey + '" r="3.4" fill="#051d18"/>' : '<path d="M' + (x - 5) + ' ' + (ey + 1) + ' Q' + x + ' ' + (ey - 5) + ' ' + (x + 5) + ' ' + (ey + 1) + '" fill="none" stroke="#051d18" stroke-width="2.6" stroke-linecap="round"/>');
    });
    if (c.brows === 1) P.push('<path d="M40 47 L54 47 M66 47 L80 47" stroke="' + hair + '" stroke-width="2.8" stroke-linecap="round"/>');
    if (c.brows === 2) P.push('<path d="M40 49 Q47 43 54 48 M66 48 Q73 43 80 49" fill="none" stroke="' + hair + '" stroke-width="2.8" stroke-linecap="round"/>');
    if (c.brows === 3) P.push('<path d="M39 48 L54 46 M66 46 L81 48" stroke="' + hair + '" stroke-width="4.6" stroke-linecap="round"/>');
    /* saç (ön katman) */
    var hs = c.hairStyle;
    if (hs === 1) P.push('<path d="M32 52 C30 28 50 20 60 20 C76 20 92 30 88 52 C84 40 76 34 60 34 C46 34 36 40 32 52Z" fill="' + hair + '"/>');
    if (hs === 2) P.push('<path d="M34 46 C36 28 50 24 60 24 C72 24 84 28 86 46 C80 36 70 32 60 32 C50 32 40 36 34 46Z" fill="' + hair + '"/>');
    if (hs === 3) P.push('<path d="M31 56 C28 26 52 18 60 18 C78 18 92 30 89 56 C84 38 74 32 60 32 C46 32 36 40 31 56Z" fill="' + hair + '"/>');
    if (hs === 4) P.push('<path d="M32 50 C32 26 50 22 60 22 C74 22 88 28 88 50 C80 36 70 34 60 34 C50 34 40 38 32 50Z" fill="' + hair + '"/>');
    if (hs === 5) P.push('<g fill="' + hair + '"><circle cx="38" cy="34" r="10"/><circle cx="50" cy="26" r="11"/><circle cx="64" cy="25" r="11"/><circle cx="77" cy="30" r="11"/><circle cx="84" cy="42" r="8"/><circle cx="34" cy="46" r="7"/></g>');
    if (hs === 6) P.push('<path d="M32 54 C28 24 62 14 80 28 C90 36 90 46 88 54 C84 42 72 34 56 36 C46 38 36 44 32 54Z" fill="' + hair + '"/>');
    if (hs === 7) P.push('<path d="M54 14 L66 14 L70 40 L50 40Z" fill="' + hair + '"/><path d="M36 50 C36 40 44 36 50 40 L50 44 C44 42 40 46 36 50Z M84 50 C84 40 76 36 70 40 L70 44 C76 42 80 46 84 50Z" fill="' + hair + '" opacity=".5"/>');
    if (hs === 8) P.push('<path d="M32 50 C32 28 50 22 60 22 C74 22 88 28 88 50 C80 38 70 34 60 34 C50 34 40 38 32 50Z" fill="' + hair + '"/>');
    /* aksesuar */
    var a = c.accessory;
    if (a === 1) P.push('<g fill="none" stroke="#051d18" stroke-width="2.4"><circle cx="47" cy="56" r="9"/><circle cx="73" cy="56" r="9"/><path d="M56 56 L64 56"/></g>');
    if (a === 2) P.push('<g fill="#021712"><rect x="36" y="49" width="22" height="13" rx="5"/><rect x="62" y="49" width="22" height="13" rx="5"/><rect x="56" y="53" width="8" height="3"/></g>');
    if (a === 3) P.push('<path d="M30 42 C30 22 44 14 60 14 C76 14 90 22 90 42 Z" fill="' + shade(out, 0.9) + '"/><rect x="26" y="40" width="68" height="7" rx="3.5" fill="' + shade(out, 0.7) + '"/>');
    if (a === 4) P.push('<path d="M30 58 C28 24 92 24 90 58" fill="none" stroke="#051d18" stroke-width="5"/><rect x="24" y="54" width="10" height="20" rx="5" fill="#051d18"/><rect x="86" y="54" width="10" height="20" rx="5" fill="#051d18"/>');
    if (a === 5) P.push('<circle cx="31" cy="70" r="3.4" fill="#fbbf24"/><circle cx="89" cy="70" r="3.4" fill="#fbbf24"/>');
    P.push('</g>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="' + s + '" height="' + s + '" role="img" aria-label="Avatar">' + P.join('') + '</svg>';
  }
  w.AethrionAvatar = { SPEC: SPEC, svg: svg, clamp: clampCfg, defaultFor: defaultFor, random: randomCfg };

  /* ===================== YARDIMCILAR ===================== */
  function h(tag, cls, txt) { var n = d.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function btn(label, cls, fn, title) { var b = h('button', cls || '', label); b.type = 'button'; if (title) b.title = title; if (fn) b.addEventListener('click', fn); return b; }
  function toast(msg, type) { if (typeof w.showNotification === 'function') { try { w.showNotification(msg, type || 'info'); return; } catch (_) {} } try { console.info('[AETHRION]', msg); } catch (_) {} }
  function me() { try { return w.Parse && Parse.User && Parse.User.current && Parse.User.current(); } catch (_) { return null; } }
  function run(name, params) { return Parse.Cloud.run(name, params || {}); }
  function errMsg(e) { var m = String(e && e.message || e || 'Hata'); return m.replace(/^Error:\s*/, '').slice(0, 160); }
  function need() { if (!me()) { toast('Önce giriş yapmalısınız!', 'error'); return false; } return true; }
  function avatarEl(user, size, cls) {
    var box = h('span', 'aso-av ' + (cls || '')); box.style.width = box.style.height = size + 'px';
    var cfg = user && user.avatar ? user.avatar : defaultFor(user && user.id);
    box.innerHTML = svg(cfg, size); return box;
  }
  function timeAgo(iso) {
    if (!iso) return ''; var t = new Date(iso).getTime(); if (!isFinite(t)) return ''; var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'şimdi'; if (s < 3600) return Math.floor(s / 60) + ' dk'; if (s < 86400) return Math.floor(s / 3600) + ' sa';
    if (s < 604800) return Math.floor(s / 86400) + ' gün'; return new Date(t).toLocaleDateString('tr-TR');
  }
  var CSS = '.aso-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,10,7,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px}' +
    '.aso-box{background:#031a15;color:#e4f0ed;border:1px solid rgba(139,169,163,.28);border-radius:18px;box-shadow:0 24px 80px rgba(5,13,12,.55);width:min(560px,100%);max-height:min(88vh,860px);display:flex;flex-direction:column;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.aso-box.wide{width:min(980px,100%);height:min(86vh,720px)}.aso-hd{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(139,169,163,.2)}.aso-hd h3{margin:0;font-size:16px;flex:1}' +
    '.aso-x{background:transparent;border:0;color:#91b9b0;font-size:20px;cursor:pointer;border-radius:8px;padding:2px 8px}.aso-x:hover{background:rgba(139,169,163,.18)}.aso-bd{padding:16px;overflow:auto;flex:1;min-height:0}' +
    '.aso-box button,.aso-box input,.aso-box textarea,.aso-box select{font:inherit;color:inherit}.aso-b{background:#0f2e28;border:1px solid rgba(139,169,163,.35);border-radius:10px;padding:8px 12px;cursor:pointer}.aso-b:hover:not(:disabled){background:#193c35}.aso-b:disabled{opacity:.5;cursor:not-allowed}' +
    '.aso-pri{background:#008f7a;border-color:#008f7a;color:#fff}.aso-pri:hover:not(:disabled){background:#009f88}.aso-bad{border-color:#e5484d;color:#f9908d}.aso-in{width:100%;background:#011510;border:1px solid rgba(139,169,163,.35);border-radius:10px;padding:9px 11px}' +
    '.aso-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.aso-grow{flex:1 1 160px;min-width:0}.aso-muted{color:#83aea4;font-size:12.5px}.aso-av{display:inline-block;border-radius:50%;overflow:hidden;flex:0 0 auto;line-height:0;background:#0f2e28}.aso-av svg{display:block}' +
    '.aso-card{border:1px solid rgba(139,169,163,.22);border-radius:14px;padding:12px;background:rgba(139,169,163,.06);margin:10px 0}.aso-item{display:flex;gap:10px;align-items:center;padding:8px;border-radius:12px;cursor:pointer}.aso-item:hover{background:rgba(139,169,163,.12)}' +
    '.aso-item .nm{font-weight:600}.aso-badge{background:#e5484d;color:#fff;border-radius:99px;font-size:11px;padding:1px 7px;font-weight:700}.aso-stats{display:flex;gap:18px}.aso-stats b{display:block;font-size:18px}.aso-stats button{background:none;border:0;cursor:pointer;text-align:left;padding:0}' +
    '.aso-ac{display:grid;grid-template-columns:200px 1fr;gap:16px}.aso-pv{display:flex;flex-direction:column;align-items:center;gap:10px}.aso-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.aso-tab{background:#0f2e28;border:1px solid transparent;border-radius:99px;padding:5px 12px;cursor:pointer}.aso-tab.on{background:#008f7a}' +
    '.aso-opts{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.aso-opt{border:2px solid transparent;border-radius:12px;background:#011510;padding:3px;cursor:pointer;line-height:0}.aso-opt.on{border-color:#009f88}.aso-sw{width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.25);cursor:pointer;padding:0}.aso-sw.on{outline:3px solid #009f88;outline-offset:2px}' +
    '.aso-dm{display:grid;grid-template-columns:300px 1fr;height:100%;min-height:0}.aso-dm>div{min-height:0;display:flex;flex-direction:column}.aso-dm .lst{border-right:1px solid rgba(139,169,163,.2)}.aso-scroll{overflow:auto;flex:1;min-height:0;padding:8px}' +
    '.aso-msgs{display:flex;flex-direction:column;gap:6px;padding:12px;overflow:auto;flex:1;min-height:0}.aso-m{max-width:78%;padding:8px 12px;border-radius:14px;background:#0f2e28;white-space:pre-wrap;word-break:break-word;align-self:flex-start;position:relative}.aso-m.me{align-self:flex-end;background:#008f7a}.aso-m small{display:block;opacity:.65;font-size:11px;margin-top:2px}.aso-m.del{font-style:italic;opacity:.6}' +
    '.aso-comp{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(139,169,163,.2)}.aso-comp textarea{flex:1;resize:none;height:44px;background:#011510;border:1px solid rgba(139,169,163,.35);border-radius:12px;padding:10px}.aso-back{display:none}' +
    '@media(max-width:720px){.aso-ac{grid-template-columns:1fr}.aso-dm{grid-template-columns:1fr}.aso-dm .thr{display:none}.aso-dm.open .thr{display:flex}.aso-dm.open .lst{display:none}.aso-back{display:inline-block}.aso-box.wide{height:92vh}}' +
    '.aso-navb{position:absolute;top:-4px;right:-4px;background:#e5484d;color:#fff;border-radius:99px;font-size:10px;line-height:1;padding:3px 5px;font-weight:700;pointer-events:none}';
  function styles() { if (d.getElementById('aso-style')) return; var s = h('style'); s.id = 'aso-style'; s.textContent = CSS; d.head.appendChild(s); }

  var openStack = [];
  function modal(title, wide) {
    styles();
    var ov = h('div', 'aso-ov'), box = h('div', 'aso-box' + (wide ? ' wide' : '')), hd = h('div', 'aso-hd'), t = h('h3', null, title), x = btn('✕', 'aso-x', function () { api.close(); }, 'Kapat');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title); x.setAttribute('aria-label', 'Kapat');
    var bd = h('div', 'aso-bd'); hd.append(t, x); box.append(hd, bd); ov.append(box);
    var timers = [], prev = d.activeElement;
    var api = { box: box, body: bd, title: t, onClose: [],
      timer: function (fn, ms) { var id = w.setInterval(fn, ms); timers.push(id); return id; },
      close: function () { timers.forEach(w.clearInterval); api.onClose.forEach(function (f) { try { f(); } catch (_) {} }); if (ov.parentNode) ov.parentNode.removeChild(ov); openStack = openStack.filter(function (m) { return m !== api; }); d.removeEventListener('keydown', key, true); try { prev && prev.focus && prev.focus(); } catch (_) {} } };
    function key(e) { if (e.key === 'Escape' && openStack[openStack.length - 1] === api) { e.stopPropagation(); api.close(); } }
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) api.close(); });
    d.addEventListener('keydown', key, true); d.body.appendChild(ov); openStack.push(api); setTimeout(function () { x.focus(); }, 0);
    return api;
  }
  function closeAll() { openStack.slice().forEach(function (m) { m.close(); }); }

  /* ===================== BENİM AVATARIM / NAVBAR ===================== */
  var mine = { id: null, avatar: null, name: '', loaded: false }, unread = 0;
  function cacheKey(id) { return 'aethrion_avatar_' + id; }
  function paintNavbar() {
    var u = me(); if (!u) return;
    var wrap = d.getElementById('navbarAvatarImg'); if (!wrap) return;
    var cfg = mine.avatar || defaultFor(u.id);
    if (!mine.avatar) { var init = d.getElementById('navbarAvatarInitial'); if (init && !mine.loaded) return; }
    wrap.innerHTML = svg(cfg, 34); wrap.style.overflow = 'hidden'; wrap.style.padding = '0';
    var host = d.getElementById('navbarAvatarWrapper'); if (!host) return; host.style.position = host.style.position || 'relative';
    var b = d.getElementById('asoNavBadge'); if (!b) { b = h('span', 'aso-navb'); b.id = 'asoNavBadge'; host.appendChild(b); }
    b.textContent = unread > 99 ? '99+' : String(unread); b.style.display = unread > 0 ? '' : 'none';
    var mb = d.getElementById('asoMenuMsgBadge'); if (mb) { mb.textContent = unread > 0 ? ' (' + unread + ')' : ''; }
  }
  function injectMenu() {
    var menu = d.getElementById('navbarAvatarMenu'); if (!menu || d.getElementById('asoMenuMsg')) return;
    function item(id, icon, label, fn) {
      var b = d.createElement('button'); b.type = 'button'; if (id) b.id = id; var i = h('span', null, icon), t = h('span', null, ' ' + label);
      b.append(i, t); b.addEventListener('click', function () { try { w.closeNavbarAvatarMenu && w.closeNavbarAvatarMenu(); } catch (_) {} fn(); }); return { b: b, t: t };
    }
    var m = item('asoMenuMsg', '💬', 'Mesajlar', function () { openMessages(); }), badge = h('span', null, ''); badge.id = 'asoMenuMsgBadge'; m.b.appendChild(badge);
    var p = item('asoMenuPeople', '👥', 'Kişi bul ve takip et', function () { openPeople(); });
    var f = item('asoMenuFollowers', '🧑‍🤝‍🧑', 'Takipçilerim', function () { openProfile(null, 'followers'); });
    var first = menu.querySelector('button'); [m.b, p.b, f.b].forEach(function (b) { menu.insertBefore(b, first); });
  }
  function hydrate() {
    var u = me(); if (!u) { mine = { id: null, avatar: null, name: '', loaded: false }; unread = 0; return Promise.resolve(); }
    if (mine.id !== u.id) { mine = { id: u.id, avatar: null, name: '', loaded: false }; try { var c = JSON.parse(localStorage.getItem(cacheKey(u.id)) || 'null'); if (c) mine.avatar = clampCfg(c); } catch (_) {} }
    return run('aeSocialGetProfile', {}).then(function (r) { mine.avatar = r.user.avatar ? clampCfg(r.user.avatar) : null; mine.name = r.user.name; mine.loaded = true; try { mine.avatar ? localStorage.setItem(cacheKey(u.id), JSON.stringify(mine.avatar)) : localStorage.removeItem(cacheKey(u.id)); } catch (_) {} injectMenu(); paintNavbar(); }).catch(function () { injectMenu(); paintNavbar(); });
  }
  function pollUnread() {
    if (!me() || d.hidden) return;
    run('aeSocialUnread', {}).then(function (r) { var n = Number(r.unread) || 0; if (n !== unread) { unread = n; paintNavbar(); } }).catch(function () {});
  }

  /* ===================== AVATAR OLUŞTURUCU ===================== */
  var GROUPS = [
    { id: 'bg', label: '🎨 Arka plan', parts: [['bg', 'Renk', 'color', 'bg']] },
    { id: 'face', label: '🙂 Yüz', parts: [['skin', 'Ten rengi', 'color', 'skin'], ['face', 'Yüz şekli', 'style'], ['blush', 'Allık', 'style']] },
    { id: 'hair', label: '💇 Saç', parts: [['hairStyle', 'Saç stili', 'style'], ['hairColor', 'Saç rengi', 'color', 'hair']] },
    { id: 'expr', label: '👀 İfade', parts: [['eyes', 'Gözler', 'style'], ['brows', 'Kaşlar', 'style'], ['mouth', 'Ağız', 'style']] },
    { id: 'beard', label: '🧔 Sakal', parts: [['beard', 'Sakal', 'style']] },
    { id: 'outfit', label: '👕 Kıyafet', parts: [['outfit', 'Stil', 'style'], ['outfitColor', 'Renk', 'color', 'outfit']] },
    { id: 'acc', label: '🕶️ Aksesuar', parts: [['accessory', 'Aksesuar', 'style']] }
  ];
  function openAvatarCreator() {
    if (!need()) return;
    var cfg = mine.avatar ? clampCfg(mine.avatar) : defaultFor(me().id), orig = JSON.stringify(cfg), tab = 'face';
    var m = modal('✨ Avatar oluştur', false), body = m.body, pv = h('div', 'aso-pv'), pvBox = h('div'), panel = h('div'), grid = h('div', 'aso-ac'), tabs = h('div', 'aso-tabs'), opts = h('div'), msg = h('div', 'aso-muted');
    pv.append(pvBox, btn('🎲 Rastgele', 'aso-b', function () { cfg = randomCfg(); redraw(); }), btn('↺ Sıfırla', 'aso-b', function () { cfg = JSON.parse(orig); redraw(); }));
    var save = btn('💾 Kaydet', 'aso-b aso-pri', function () {
      save.disabled = true; msg.textContent = 'Kaydediliyor…';
      run('aeSocialSaveAvatar', { avatar: cfg }).then(function (r) {
        mine.avatar = clampCfg(r.avatar); try { localStorage.setItem(cacheKey(me().id), JSON.stringify(mine.avatar)); } catch (_) {} paintNavbar(); toast('Avatarın kaydedildi. Profilinde görünür.', 'success'); m.close();
      }).catch(function (e) { save.disabled = false; msg.textContent = errMsg(e); });
    });
    pv.append(save); panel.append(tabs, opts, msg); grid.append(pv, panel); body.append(grid);
    function redraw() { pvBox.replaceChildren(avatarEl({ avatar: cfg }, 168)); drawOpts(); }
    function drawTabs() { tabs.replaceChildren(); GROUPS.forEach(function (g) { var t = btn(g.label, 'aso-tab' + (g.id === tab ? ' on' : ''), function () { tab = g.id; drawTabs(); drawOpts(); }); tabs.append(t); }); }
    function drawOpts() {
      opts.replaceChildren(); var g = GROUPS.filter(function (x) { return x.id === tab; })[0];
      g.parts.forEach(function (p) {
        var key = p[0]; opts.append(h('div', 'aso-muted', p[1])); var row = h('div', 'aso-opts');
        for (var i = 0; i < SPEC[key]; i++) (function (i) {
          var on = cfg[key] === i, b;
          if (p[2] === 'color') { b = h('button', 'aso-sw' + (on ? ' on' : '')); b.type = 'button'; b.style.background = PAL[p[3]][i]; b.setAttribute('aria-label', p[1] + ' ' + (i + 1)); }
          else { b = h('button', 'aso-opt' + (on ? ' on' : '')); b.type = 'button'; var t = JSON.parse(JSON.stringify(cfg)); t[key] = i; b.innerHTML = svg(t, 56); b.title = (LABEL[key] && LABEL[key][i]) || ''; b.setAttribute('aria-label', (LABEL[key] && LABEL[key][i]) || p[1] + ' ' + (i + 1)); }
          b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.addEventListener('click', function () { cfg[key] = i; pvBox.replaceChildren(avatarEl({ avatar: cfg }, 168)); drawOpts(); }); row.append(b);
        })(i);
        opts.append(row);
      });
    }
    drawTabs(); redraw();
  }

  /* ===================== PROFİL ===================== */
  function userRow(u, onOpen, extra) {
    var r = h('div', 'aso-item'), info = h('div', 'aso-grow'); info.append(h('div', 'nm', u.name), h('div', 'aso-muted', u.level || ''));
    r.append(avatarEl(u, 40), info); if (extra) r.append(extra);
    r.addEventListener('click', function (e) { if (e.target.closest('button')) return; onOpen(u); }); return r;
  }
  function openProfile(userId, startTab) {
    if (!need()) return; var m = modal('Profil', false); loadProfile(m, userId || null, startTab || null); return m;
  }
  function loadProfile(m, userId, startTab) {
    m.body.replaceChildren(h('p', 'aso-muted', 'Yükleniyor…'));
    run('aeSocialGetProfile', userId ? { userId: userId } : {}).then(function (p) { renderProfile(m, p, startTab); }).catch(function (e) { m.body.replaceChildren(h('p', null, errMsg(e))); });
  }
  function renderProfile(m, p, startTab) {
    var u = p.user, b = m.body; b.replaceChildren(); m.title.textContent = u.isSelf ? 'Profilim' : u.name;
    var head = h('div', 'aso-row'), info = h('div', 'aso-grow'), stats = h('div', 'aso-stats');
    if (u.isSelf) { mine.avatar = u.avatar ? clampCfg(u.avatar) : mine.avatar; paintNavbar(); }
    info.append(h('h2', null, u.name), h('div', 'aso-muted', (u.level || '') + ' · ' + u.points + ' puan' + (u.joinedAt ? ' · üyelik ' + new Date(u.joinedAt).toLocaleDateString('tr-TR') : '')));
    if (p.followsYou && !u.isSelf) info.append(h('div', 'aso-muted', '✓ Seni takip ediyor'));
    head.append(avatarEl(u, 88), info); b.append(head);
    if (u.bio) b.append(h('p', null, u.bio));
    if (u.badges && u.badges.length) { var bd = h('div', 'aso-row'); u.badges.forEach(function (x) { bd.append(h('span', 'aso-badge', x)); }); b.append(bd); }
    function stat(n, label, kind) { var s = h('button'); s.type = 'button'; s.append(h('b', null, String(n)), h('span', 'aso-muted', label)); s.addEventListener('click', function () { showList(kind); }); return s; }
    stats.append(stat(p.counts.followers, 'takipçi', 'followers'), stat(p.counts.following, 'takip edilen', 'following')); b.append(h('div', 'aso-card')); b.lastChild.append(stats);
    var actions = h('div', 'aso-row'); b.append(actions);
    if (u.isSelf) {
      actions.append(btn('✨ Avatarı değiştir', 'aso-b aso-pri', function () { m.close(); openAvatarCreator(); }), btn('✏️ Profili düzenle', 'aso-b', function () { editProfile(m, p); }), btn('💬 Mesajlarım', 'aso-b', function () { m.close(); openMessages(); }), btn('👥 Kişi bul', 'aso-b', function () { m.close(); openPeople(); }));
    } else {
      var follow = btn(p.isFollowing ? '✓ Takiptesin' : '+ Takip et', 'aso-b' + (p.isFollowing ? '' : ' aso-pri'), function () {
        follow.disabled = true; run('aeSocialFollow', { userId: u.id, follow: !p.isFollowing }).then(function () { loadProfile(m, u.id); }).catch(function (e) { follow.disabled = false; toast(errMsg(e), 'error'); });
      });
      var dm = btn('💬 Mesaj at', 'aso-b', function () { m.close(); openMessages({ userId: u.id }); }); dm.disabled = !p.canMessage; if (!p.canMessage) dm.title = 'Bu kullanıcıya mesaj gönderilemez';
      var blk = btn(p.blockedByMe ? '🔓 Engeli kaldır' : '🚫 Engelle', 'aso-b aso-bad', function () {
        if (!p.blockedByMe && !w.confirm(u.name + ' engellensin mi? Takip ilişkileri kaldırılır ve mesajlaşamazsınız.')) return;
        blk.disabled = true; run('aeSocialBlock', { userId: u.id, block: !p.blockedByMe }).then(function () { loadProfile(m, u.id); }).catch(function (e) { blk.disabled = false; toast(errMsg(e), 'error'); });
      });
      var rep = btn('🚩 Şikayet et', 'aso-b', function () { reportUser(u); });
      actions.append(follow, dm, blk, rep); if (p.blockedMe) b.append(h('p', 'aso-muted', 'Bu kullanıcı seni engellemiş; takip ve mesaj kapalı.'));
    }
    var listBox = h('div'); b.append(listBox);
    function showList(kind) {
      listBox.replaceChildren(h('p', 'aso-muted', 'Yükleniyor…'));
      run('aeSocialFollowList', { userId: u.id, kind: kind }).then(function (r) {
        listBox.replaceChildren(h('h4', null, (kind === 'followers' ? 'Takipçiler' : 'Takip edilenler') + ' (' + r.total + ')'));
        if (!r.users.length) listBox.append(h('p', 'aso-muted', 'Henüz kimse yok.'));
        r.users.forEach(function (x) {
          var extra = null; if (!x.isSelf) { extra = btn(x.isFollowing ? 'Takiptesin' : '+ Takip', 'aso-b', function () { extra.disabled = true; run('aeSocialFollow', { userId: x.id, follow: !x.isFollowing }).then(function () { showList(kind); }).catch(function (e) { extra.disabled = false; toast(errMsg(e), 'error'); }); }); }
          listBox.append(userRow(x, function (z) { loadProfile(m, z.id); }, extra));
        });
      }).catch(function (e) { listBox.replaceChildren(h('p', null, errMsg(e))); });
    }
    if (startTab === 'followers' || startTab === 'following') showList(startTab);
  }
  function editProfile(m, p) {
    var b = m.body; b.replaceChildren(); m.title.textContent = 'Profili düzenle';
    var name = h('input', 'aso-in'), bio = h('textarea', 'aso-in'), msg = h('div', 'aso-muted'); name.value = p.user.name; name.maxLength = 40; bio.value = p.user.bio || ''; bio.maxLength = 280; bio.rows = 4;
    var save = btn('Kaydet', 'aso-b aso-pri', function () {
      save.disabled = true; run('aeSocialUpdateProfile', { name: name.value, bio: bio.value }).then(function () { toast('Profil güncellendi.', 'success'); loadProfile(m, null); }).catch(function (e) { save.disabled = false; msg.textContent = errMsg(e); });
    });
    b.append(h('label', 'aso-muted', 'Görünen ad'), name, h('label', 'aso-muted', 'Hakkında (en fazla 280 karakter)'), bio, h('div', 'aso-row'), msg); b.lastChild.previousSibling.append(save, btn('Vazgeç', 'aso-b', function () { loadProfile(m, null); }));
  }
  function reportUser(u) {
    var reason = w.prompt(u.name + ' için şikayet sebebini kısaca yaz:'); if (reason == null) return;
    run('aeSocialReport', { userId: u.id, reason: reason }).then(function () { toast('Şikayetin alındı. Teşekkürler.', 'success'); }).catch(function (e) { toast(errMsg(e), 'error'); });
  }

  /* ===================== KİŞİ BUL ===================== */
  function openPeople() {
    if (!need()) return; var m = modal('👥 Kişi bul ve takip et', false), q = h('input', 'aso-in'), res = h('div'), timer = null, seq = 0;
    q.placeholder = 'Ad ile ara (en az 2 harf)'; q.setAttribute('aria-label', 'Kişi ara'); m.body.append(q, h('p', 'aso-muted', 'Aradığın kişinin profiline basarak takip edebilir veya mesaj atabilirsin.'), res); setTimeout(function () { q.focus(); }, 30);
    q.addEventListener('input', function () {
      clearTimeout(timer); var v = q.value.trim(); if (v.length < 2) { res.replaceChildren(); return; }
      timer = setTimeout(function () {
        var my = ++seq; res.replaceChildren(h('p', 'aso-muted', 'Aranıyor…'));
        run('aeSocialSearch', { query: v }).then(function (r) {
          if (my !== seq) return; res.replaceChildren(); if (!r.users.length) res.append(h('p', 'aso-muted', 'Sonuç bulunamadı.'));
          r.users.forEach(function (u) {
            var box = h('div', 'aso-row'), f = btn(u.isFollowing ? 'Takiptesin' : '+ Takip', 'aso-b', function () { f.disabled = true; run('aeSocialFollow', { userId: u.id, follow: !u.isFollowing }).then(function () { u.isFollowing = !u.isFollowing; f.textContent = u.isFollowing ? 'Takiptesin' : '+ Takip'; f.disabled = false; }).catch(function (e) { f.disabled = false; toast(errMsg(e), 'error'); }); });
            var dmb = btn('💬', 'aso-b', function () { m.close(); openMessages({ userId: u.id }); }, 'Mesaj at'); box.append(f, dmb);
            res.append(userRow(u, function (z) { m.close(); openProfile(z.id); }, box));
          });
        }).catch(function (e) { if (my === seq) res.replaceChildren(h('p', null, errMsg(e))); });
      }, 350);
    });
  }

  /* ===================== DM ===================== */
  function openMessages(opts) {
    if (!need()) return; opts = opts || {};
    var m = modal('💬 Mesajlar', true); m.body.style.padding = '0'; m.body.style.display = 'flex';
    var root = h('div', 'aso-dm'), lst = h('div', 'lst'), thr = h('div', 'thr'); root.append(lst, thr); m.body.append(root); m.body.firstChild.style.flex = '1';
    var st = { convs: [], cur: null, lastKey: '' };
    var search = h('input', 'aso-in'); search.placeholder = '＋ Yeni mesaj: ad ara'; search.style.margin = '8px'; search.style.width = 'calc(100% - 16px)'; search.setAttribute('aria-label', 'Yeni mesaj için kişi ara');
    var found = h('div'), list = h('div', 'aso-scroll'); lst.append(search, found, list);
    var timer = null; search.addEventListener('input', function () {
      clearTimeout(timer); var v = search.value.trim(); if (v.length < 2) { found.replaceChildren(); return; }
      timer = setTimeout(function () { run('aeSocialSearch', { query: v }).then(function (r) { found.replaceChildren(); r.users.slice(0, 6).forEach(function (u) { found.append(userRow(u, function () { search.value = ''; found.replaceChildren(); openWith(u.id); })); }); }).catch(function () {}); }, 350);
    });
    function showEmpty() { thr.replaceChildren(); var e = h('div', 'aso-scroll'); e.append(h('p', 'aso-muted', 'Bir konuşma seç veya yukarıdan yeni mesaj başlat.')); thr.append(e); }
    function drawList() {
      list.replaceChildren(); if (!st.convs.length) list.append(h('p', 'aso-muted', 'Henüz mesajın yok. Birinin profilinden “Mesaj at”a bas veya yukarıdan ara.'));
      st.convs.forEach(function (c) {
        var row = h('div', 'aso-item'), info = h('div', 'aso-grow'); info.append(h('div', 'nm', c.user.name), h('div', 'aso-muted', (c.lastMessage || '—').slice(0, 40) + (c.lastTime ? ' · ' + timeAgo(c.lastTime) : '')));
        row.append(avatarEl(c.user, 40), info); if (c.unread) row.append(h('span', 'aso-badge', String(c.unread)));
        if (st.cur === c.id) row.style.background = 'rgba(0,143,122,.2)'; row.addEventListener('click', function () { openConv(c.id); }); list.append(row);
      });
    }
    function loadList() {
      return run('aeSocialConversations', {}).then(function (r) {
        st.convs = r.conversations.map(function (c) { return { id: c.id, user: c.user, lastMessage: c.lastMessage, lastTime: c.lastMessageTime && (c.lastMessageTime.iso || c.lastMessageTime), unread: c.unread, blocked: c.blocked }; });
        unread = r.unreadTotal; paintNavbar(); drawList();
      }).catch(function (e) { list.replaceChildren(h('p', null, errMsg(e))); });
    }
    function openWith(userId) {
      run('aeSocialOpenConversation', { userId: userId }).then(function (r) { return loadList().then(function () { openConv(r.conversationId); }); }).catch(function (e) { toast(errMsg(e), 'error'); });
    }
    function openConv(id) { st.cur = id; st.lastKey = ''; root.classList.add('open'); drawList(); renderThread(true); }
    function renderThread(first) {
      var id = st.cur; if (!id) return;
      run('aeSocialMessages', { conversationId: id }).then(function (r) {
        if (st.cur !== id) return; var key = r.messages.map(function (x) { return x.id + (x.read ? 'r' : '') + (x.deleted ? 'd' : ''); }).join(',') + '|' + r.blockedByMe + r.blockedMe;
        if (key === st.lastKey && !first) return; st.lastKey = key;
        var oldLog = thr.querySelector('.aso-msgs'), keep = oldLog ? oldLog.scrollHeight - oldLog.scrollTop - oldLog.clientHeight < 60 : true, draft = thr.querySelector('textarea') ? thr.querySelector('textarea').value : '';
        thr.replaceChildren(); var hd = h('div', 'aso-hd'), who = h('div', 'aso-row aso-grow'); who.style.cursor = 'pointer'; who.append(avatarEl(r.user || {}, 34), h('b', null, r.user ? r.user.name : 'Kullanıcı'));
        if (r.user) who.addEventListener('click', function () { m.close(); openProfile(r.user.id); });
        hd.append(btn('←', 'aso-x aso-back', function () { root.classList.remove('open'); st.cur = null; loadList(); }, 'Geri'), who);
        if (r.user) hd.append(btn(r.blockedByMe ? '🔓' : '🚫', 'aso-x', function () { if (!r.blockedByMe && !w.confirm(r.user.name + ' engellensin mi?')) return; run('aeSocialBlock', { userId: r.user.id, block: !r.blockedByMe }).then(function () { renderThread(true); loadList(); }).catch(function (e) { toast(errMsg(e), 'error'); }); }, r.blockedByMe ? 'Engeli kaldır' : 'Engelle'), btn('🚩', 'aso-x', function () { reportUser(r.user); }, 'Şikayet et'));
        var log = h('div', 'aso-msgs'); log.setAttribute('aria-live', 'polite');
        if (!r.messages.length) log.append(h('p', 'aso-muted', 'Henüz mesaj yok. İlk mesajı sen yaz 👋'));
        r.messages.forEach(function (x) {
          var b = h('div', 'aso-m' + (x.mine ? ' me' : '') + (x.deleted ? ' del' : ''), x.deleted ? 'Bu mesaj silindi' : x.text); b.append(h('small', null, timeAgo(x.createdAt) + (x.mine && x.read && !x.deleted ? ' · ✓ okundu' : '')));
          if (x.mine && !x.deleted) { var del = btn('🗑', 'aso-x', function () { if (!w.confirm('Mesaj silinsin mi?')) return; run('aeSocialDeleteMessage', { messageId: x.id }).then(function () { renderThread(true); }).catch(function (e) { toast(errMsg(e), 'error'); }); }, 'Sil'); del.style.cssText = 'position:absolute;top:-6px;right:-6px;font-size:11px;padding:0 5px;background:#0f2e28'; b.append(del); }
          log.append(b);
        });
        var comp = h('div', 'aso-comp'), ta = h('textarea'), send = btn('Gönder', 'aso-b aso-pri'); ta.placeholder = 'Mesajını yaz…'; ta.maxLength = 2000; ta.value = draft; ta.setAttribute('aria-label', 'Mesaj'); comp.append(ta, send);
        if (r.blockedByMe || r.blockedMe) { ta.disabled = send.disabled = true; ta.placeholder = r.blockedByMe ? 'Bu kullanıcıyı engelledin.' : 'Bu kullanıcıya mesaj gönderemezsin.'; }
        function doSend() {
          var t = ta.value.trim(); if (!t || send.disabled) return; send.disabled = true;
          run('aeSocialSend', { conversationId: id, text: t }).then(function () { ta.value = ''; send.disabled = false; renderThread(true); loadList(); }).catch(function (e) { send.disabled = false; toast(errMsg(e), 'error'); });
        }
        send.addEventListener('click', doSend); ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } });
        thr.append(hd, log, comp); if (keep || first) log.scrollTop = log.scrollHeight; if (first) ta.focus();
      }).catch(function (e) { thr.replaceChildren(h('p', 'aso-scroll', errMsg(e))); });
    }
    showEmpty(); loadList().then(function () { if (opts.userId) openWith(opts.userId); else if (opts.conversationId) openConv(opts.conversationId); });
    m.timer(function () { if (d.hidden) return; loadList(); if (st.cur) renderThread(false); }, 6000);
    m.onClose.push(function () { pollUnread(); });
    return m;
  }

  /* ===================== GLOBAL KANCALAR (eski sistemin yerine) ===================== */
  function installHooks() {
    w.openAvatarCreator = openAvatarCreator;
    w.viewProfile = function (id) { return openProfile(id); };
    w.openAethrionProfile = function (id) { return openProfile(id); };
    w.startConversation = function (id) { return openMessages(id ? { userId: id } : {}); };
    w.openDmModal = function (id) { return openMessages(id ? { userId: id } : {}); };
    w.toggleFollow = function (id) { if (!need()) return; return run('aeSocialFollow', { userId: id, follow: true }).then(function (r) { toast('Takip ediliyor.', 'success'); return r; }).catch(function (e) { toast(errMsg(e), 'error'); }); };
    w.openAethrionMessages = function () { return openMessages(); };
    w.openAethrionPeople = openPeople;
    w.openAethrionFollowers = function () { return openProfile(null, 'followers'); };
    w.openProfileModal = function () { return openProfile(); };
    w.AethrionSocial = { openAvatarCreator: openAvatarCreator, openProfile: openProfile, openMessages: openMessages, openPeople: openPeople, closeAll: closeAll, hydrate: hydrate };
  }
  installHooks(); [800, 2500, 6000].forEach(function (t) { setTimeout(installHooks, t); }); w.addEventListener('load', function () { installHooks(); });
  function boot() { hydrate().then(pollUnread); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
  setInterval(function () { if (!me()) { if (mine.id) { mine = { id: null, avatar: null, name: '', loaded: false }; unread = 0; } return; } if (mine.id !== me().id) hydrate(); pollUnread(); injectMenu(); }, 30000);
  w.addEventListener('focus', function () { if (me()) pollUnread(); });
  [3000, 8000].forEach(function (t) { setTimeout(function () { if (me() && !mine.loaded) hydrate(); }, t); });
})(window, document);
