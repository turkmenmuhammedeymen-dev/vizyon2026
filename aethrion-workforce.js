(function (w, d) {
  'use strict';
  if (w.__aethrionWorkforceReady) return;
  w.__aethrionWorkforceReady = true;

  var panel = null, catalog = [], selected = [], busy = false, selectedFile = null;

  function currentUser() {
    try { return w.Parse && w.Parse.User && w.Parse.User.current ? w.Parse.User.current() : null; }
    catch (_) { return null; }
  }
  function notify(message, type) {
    if (typeof w.showNotification === 'function') {
      try { w.showNotification(message, type || 'warning'); return; } catch (_) {}
    }
    console.warn('[AETHRION Workforce]', message);
  }
  function el(tag, attrs, text) {
    var node = d.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'className') node.className = attrs[key];
      else if (key === 'id') node.id = attrs[key];
      else if (key === 'type' || key === 'placeholder' || key === 'aria-label' || key === 'title') node.setAttribute(key, attrs[key]);
      else if (key === 'style') node.style.cssText = attrs[key];
    });
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function ensurePanel() {
    if (panel && panel.isConnected) return panel;
    panel = el('section', { id: 'aethrionWorkforcePanel', 'aria-hidden': 'true' });
    panel.style.cssText = 'position:fixed;inset:0;z-index:2147483200;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(0,10,7,.82);backdrop-filter:blur(14px);';
    var shell = el('div', { className: 'aew-shell' });
    shell.style.cssText = 'width:min(1080px,100%);height:min(850px,calc(100dvh - 32px));display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(86,205,189,.25);border-radius:22px;background:linear-gradient(150deg,#06211c,#00130e);color:#ebf7f4;box-shadow:0 30px 100px #050d0caa;font:14px/1.5 Inter,system-ui,sans-serif;';
    var header = el('header', { style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px;border-bottom:1px solid #88c7bc2b' });
    var brand = el('div');
    brand.appendChild(el('div', { style: 'font-size:10px;letter-spacing:.2em;color:#70e4d7;font-weight:900' }, 'AETHRION · MULTI-AGENT SYSTEM'));
    brand.appendChild(el('h2', { style: 'margin:3px 0;font-size:22px' }, 'AI Workforce'));
    brand.appendChild(el('p', { style: 'margin:0;color:#94b8b1;font-size:12px' }, 'Uzman çalışan ağı · görev başına en fazla 3 paralel uzman'));
    var close = el('button', { type: 'button', 'aria-label': 'Kapat', style: 'width:40px;height:40px;border:1px solid #88c7bc44;border-radius:12px;background:#ffffff0b;color:#fff;font-size:22px;cursor:pointer' }, '×');
    close.addEventListener('click', closePanel);
    header.append(brand, close);
    var body = el('div', { className: 'aew-body', style: 'display:grid;grid-template-columns:minmax(260px,.8fr) minmax(0,1.5fr);gap:14px;padding:14px;min-height:0;flex:1;overflow:hidden' });
    var left = el('div', { style: 'display:flex;flex-direction:column;min-height:0;gap:10px' });
    var search = el('input', { type: 'search', placeholder: 'Uzman ara…', style: 'width:100%;padding:11px 12px;border:1px solid #88c7bc44;border-radius:11px;background:#ffffff09;color:#fff;outline:none' });
    var hint = el('p', { style: 'margin:0;color:#94b8b1;font-size:11px' }, 'Otomatik seçim varsayılandır. İstersen en fazla 3 uzmanı kendin seçebilirsin.');
    var list = el('div', { style: 'overflow:auto;min-height:0;border:1px solid #88c7bc22;border-radius:12px;padding:8px' });
    var right = el('div', { style: 'display:flex;flex-direction:column;gap:10px;min-height:0' });
    var task = el('textarea', { placeholder: 'Yapılmasını istediğin görevi ayrıntılı yaz…', style: 'width:100%;min-height:130px;max-height:220px;resize:vertical;padding:13px;border:1px solid #88c7bc44;border-radius:12px;background:#ffffff09;color:#fff;font:inherit;outline:none' });
    var fileInput = el('input', { type: 'file', 'aria-label': 'Analiz edilecek dosya', style: 'width:100%;padding:10px;border:1px dashed #88c7bc44;border-radius:10px;background:#ffffff05;color:#c3ded8;font-size:11px' });
    fileInput.setAttribute('accept', '.pdf,.txt,.md,.csv,.json,.js,.ts,.py,.html,.css,.xml,.yaml,.yml,.log,.sql,.sh,image/*,audio/*,video/*');
    fileInput.addEventListener('change', function () {
      selectedFile = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      if (selectedFile && selectedFile.size > 8 * 1024 * 1024) { selectedFile = null; fileInput.value = ''; notify('Dosya en fazla 8 MB olabilir.'); }
    });
    var controls = el('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' });
    var auto = el('button', { type: 'button', style: 'padding:9px 12px;border:1px solid #70e4d766;border-radius:10px;background:#70e4d718;color:#caf5ef;cursor:pointer;font-weight:700' }, 'Otomatik uzman seçimi');
    auto.addEventListener('click', function () { selected = []; renderWorkers(search.value); });
    var run = el('button', { type: 'button', style: 'padding:10px 16px;border:0;border-radius:10px;background:linear-gradient(135deg,#c1ece6,#66d0b0);color:#001411;cursor:pointer;font-weight:900' }, 'Görevi çalıştır');
    run.addEventListener('click', function () { runTask(task, run, results, status); });
    controls.append(auto, run);
    var status = el('div', { className: 'aew-status', style: 'padding:9px 11px;border:1px solid #88c7bc22;border-radius:10px;color:#a3c4bd;font-size:11px' }, 'Uzman kataloğu yükleniyor…');
    var results = el('div', { style: 'flex:1;min-height:0;overflow:auto;border:1px solid #88c7bc22;border-radius:12px;padding:12px' });
    results.appendChild(el('p', { style: 'margin:0;color:#94b8b1' }, 'Görev çıktıları burada gösterilecek.'));
    right.append(task, fileInput, controls, status, results);
    left.append(search, hint, list);
    body.append(left, right);
    shell.append(header, body);
    panel.appendChild(shell);
    panel.addEventListener('click', function (event) { if (event.target === panel) closePanel(); });
    if (!d.getElementById('aewResponsiveStyles')) {
      var responsiveStyles = d.createElement('style');
      responsiveStyles.id = 'aewResponsiveStyles';
      responsiveStyles.textContent = '@media(max-width:720px){#aethrionWorkforcePanel .aew-body{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(150px,35vh) minmax(0,1fr)!important;overflow:auto!important}#aethrionWorkforcePanel .aew-body>div{min-height:180px!important}#aethrionWorkforcePanel .aew-body>div:last-child{min-height:420px!important}}';
      (d.head || d.documentElement).appendChild(responsiveStyles);
    }
    d.body.appendChild(panel);
    search.addEventListener('input', function () { renderWorkers(search.value); });
    return panel;
  }
  function renderWorkers(filter) {
    var list = panel && panel.querySelector('.aew-shell > div > div:first-child > div:last-child');
    if (!list) return;
    list.textContent = '';
    var q = String(filter || '').toLocaleLowerCase('tr-TR');
    catalog.filter(function (worker) {
      return (worker.name + ' ' + worker.department + ' ' + worker.mission).toLocaleLowerCase('tr-TR').indexOf(q) >= 0;
    }).forEach(function (worker) {
      var label = el('label', { style: 'display:flex;gap:9px;align-items:flex-start;padding:9px;border-radius:9px;border-bottom:1px solid #88c7bc18;cursor:pointer' });
      var checkbox = el('input', { type: 'checkbox' });
      checkbox.checked = selected.indexOf(worker.id) >= 0;
      checkbox.addEventListener('change', function () {
        if (checkbox.checked) {
          if (selected.length >= 3) { checkbox.checked = false; notify('Bir görevde en fazla 3 uzman seçebilirsin.'); return; }
          selected.push(worker.id);
        } else selected = selected.filter(function (id) { return id !== worker.id; });
      });
      var text = el('span');
      text.appendChild(el('strong', { style: 'display:block;color:#e6f7f4;font-size:12px' }, worker.name));
      text.appendChild(el('small', { style: 'display:block;color:#81aca4;font-size:10px' }, worker.department + ' · ' + worker.mission));
      text.appendChild(el('small', { style: 'display:block;color:#70e4d7;font-size:9px;margin-top:3px' }, 'Araçlar: ' + ((worker.allowedTools || []).map(function (tool) { return tool === 'web_search' ? 'Salt-okunur web araştırması' : tool === 'file_analysis' ? 'Kullanıcı dosyası analizi' : 'Araç yok'; }).join(' · ') || 'Araç yok')));
      label.append(checkbox, text);
      list.appendChild(label);
    });
    if (!list.childNodes.length) list.appendChild(el('p', { style: 'color:#94b8b1;font-size:12px' }, 'Eşleşen uzman bulunamadı.'));
  }
  async function loadCatalog() {
    if (catalog.length) return;
    var result = await w.Parse.Cloud.run('aethrionWorkforceCatalog', {});
    if (!result || result.success !== true || !Array.isArray(result.workers) || result.workers.length < 63 || result.workerCount !== result.workers.length || result.maxParallelWorkers !== 3) {
      throw new Error('Uzman kataloğu doğrulanamadı; 63 veya daha fazla çalışan ve 3 paralel görev sınırı bekleniyordu.');
    }
    var ids = result.workers.map(function (worker) { return worker && worker.id; });
    if (ids.some(function (id) { return typeof id !== 'string' || !/^[a-z_]{2,48}$/.test(id); }) || new Set(ids).size !== result.workerCount) {
      throw new Error('Uzman kataloğunda eksik veya yinelenen çalışan kimliği var.');
    }
    catalog = result.workers;
    renderWorkers('');
  }
  function readFileAsBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result || '');
        var comma = dataUrl.indexOf(',');
        if (comma < 0) reject(new Error('Dosya okunamadı.'));
        else resolve(dataUrl.slice(comma + 1));
      };
      reader.onerror = function () { reject(new Error('Dosya okunamadı.')); };
      reader.readAsDataURL(file);
    });
  }
  async function runTask(taskInput, button, results, status) {
    if (busy) return;
    var user = currentUser();
    var task = taskInput.value.trim();
    if (!user) { notify('AI Workforce için önce giriş yapmalısın.', 'error'); return; }
    if (!task) { notify('Önce bir görev yaz.', 'warning'); taskInput.focus(); return; }
    if (task.length > 4000) { notify('Görev en fazla 4.000 karakter olabilir.', 'warning'); return; }
    busy = true; button.disabled = true; button.textContent = 'Çalışıyor…';
    status.textContent = 'Uzmanlar görevi değerlendiriyor…'; results.textContent = '';
    try {
      var runParams = { task: task, workerIds: selected.slice(0, 3) };
      if (selectedFile) {
        runParams.fileBase64 = await readFileAsBase64(selectedFile);
        runParams.fileName = selectedFile.name;
        runParams.fileType = selectedFile.type || 'application/octet-stream';
      }
      var response = await w.Parse.Cloud.run('aethrionWorkforceRun', runParams);
      if (!response || response.success !== true || !Array.isArray(response.workers) || !response.workers.length || response.workers.length > 3) throw new Error('Çalışanlardan geçerli sonuç alınamadı.');
      if (response.workers.some(function (worker) { return !worker || typeof worker.workerId !== 'string' || typeof worker.success !== 'boolean'; })) {
        throw new Error('Uzman sonuç sözleşmesi geçersiz; sonuçlar güvenli biçimde gösterilmedi.');
      }
      response.workers.forEach(function (worker) {
        var card = el('article', { style: 'padding:12px;margin-bottom:10px;border:1px solid #88c7bc2b;border-radius:12px;background:#ffffff06' });
        card.appendChild(el('div', { style: 'font-weight:900;color:#80ebdf;font-size:12px;margin-bottom:6px' }, worker.workerName + (worker.success ? ' · Tamamlandı' : ' · Yanıt alınamadı')));
        card.appendChild(el('p', { style: 'margin:0;white-space:pre-wrap;overflow-wrap:anywhere;color:#d6ece8;font-size:12px;line-height:1.65' }, worker.success ? worker.reply : (worker.error || 'Uzman başarısız oldu.')));
        if (Array.isArray(worker.usedTools) && worker.usedTools.length) card.appendChild(el('small', { style: 'display:block;color:#70e4d7;margin-top:7px;font-size:10px' }, 'Kullanılan araçlar: ' + worker.usedTools.join(', ')));
        results.appendChild(card);
      });
      var usedTools = [];
      if (response.researchUsed) usedTools.push('web araştırması');
      if (response.fileUsed) usedTools.push('dosya analizi');
      if (response.memoryUsed) usedTools.push('izinli kişisel bellek');
      status.textContent = 'Görev ' + (response.taskState || 'tamamlandı') + ' · ' + response.workers.length + ' uzman sonucu' + (usedTools.length ? ' · Kullanılan kaynaklar: ' + usedTools.join(', ') : '') + (response.auditSaved ? ' · Denetim kaydı oluşturuldu' : ' · Denetim kaydı yazılamadı') + '. Harici sistemlerde işlem yapılmadı; çıktılar uzman değerlendirmesidir.';
    } catch (error) {
      status.textContent = 'Görev tamamlanamadı: ' + String(error && error.message || error).slice(0, 180);
      notify(status.textContent, 'error');
    } finally {
      busy = false; button.disabled = false; button.textContent = 'Görevi çalıştır';
    }
  }
  function openPanel() {
    if (!currentUser()) { notify('AI Workforce için önce giriş yapmalısın.', 'warning'); return false; }
    ensurePanel();
    panel.style.display = 'flex'; panel.setAttribute('aria-hidden', 'false');
    loadCatalog().then(function () {
      var status = panel.querySelector('.aew-status');
      if (status) status.textContent = catalog.length + ' uzman hazır. Otomatik yönlendirme veya en fazla 3 uzman seçimi kullanılabilir.';
    }).catch(function (error) {
      var status = panel.querySelector('.aew-status');
      if (status) status.textContent = 'Uzman kataloğu yüklenemedi: ' + String(error.message || error);
    });
    return true;
  }
  function closePanel() {
    if (!panel) return;
    panel.style.display = 'none'; panel.setAttribute('aria-hidden', 'true');
    if (typeof w.aethrionShowHome === 'function') w.aethrionShowHome();
  }
  w.openAethrionWorkforcePanel = openPanel;
  w.closeAethrionWorkforcePanel = closePanel;
  w.aethrionWorkforceStatus = function () { return { catalogSize: catalog.length, selectedWorkers: selected.length, busy: busy }; };
})(window, document);
