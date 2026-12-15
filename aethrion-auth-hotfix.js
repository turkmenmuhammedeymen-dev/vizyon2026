/* AETHRION auth/dashboard recovery hotfix — bounded UI waits and verified-account routing. */
(function (window, document) {
  'use strict';
  function notify(message, type) {
    try { if (typeof window.showNotification === 'function') window.showNotification(message, type || 'error'); else console.warn('[AETHRION Auth Recovery]', message); }
    catch (_) { console.warn('[AETHRION Auth Recovery]', message); }
  }
  function authWithTimeout(promise, ms, label) {
    var timer;
    return Promise.race([
      Promise.resolve(promise),
      new Promise(function (_, reject) {
        timer = window.setTimeout(function () {
          var error = new Error(label + ' timed out after ' + ms + 'ms');
          error.code = 'AETHRION_AUTH_TIMEOUT';
          reject(error);
        }, ms);
      })
    ]).finally(function () { if (timer) window.clearTimeout(timer); });
  }
  function hideBusyLayers() {
    ['aeAuthProgressOverlay', 'aethrionAuthBusyOverlay'].forEach(function (id) {
      var node = document.getElementById(id);
      if (!node) return;
      node.classList.remove('is-visible');
      node.setAttribute('aria-hidden', 'true');
      node.style.setProperty('display', 'none', 'important');
      node.style.pointerEvents = 'none';
    });
    document.querySelectorAll('#formRegister button, #formLogin button, #formVerify button').forEach(function (button) {
      if (button.getAttribute('aria-busy') === 'true') {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.classList.remove('ae-auth-busy');
      }
    });
  }
  function showAuthenticatedDashboard() {
    var user = null;
    try { user = window.Parse && window.Parse.User && window.Parse.User.current(); } catch (_) {}
    if (!user) return false;
    var dashboard = document.getElementById('dashboardArea');
    var main = document.getElementById('mainSite');
    var auth = document.getElementById('authModal');
    if (dashboard) {
      dashboard.style.setProperty('display', 'block', 'important');
      dashboard.style.setProperty('visibility', 'visible', 'important');
      dashboard.style.setProperty('opacity', '1', 'important');
      dashboard.style.setProperty('pointer-events', 'auto', 'important');
    }
    if (main) main.style.setProperty('display', 'none', 'important');
    if (auth) { auth.style.setProperty('display', 'none', 'important'); auth.setAttribute('aria-hidden', 'true'); }
    if (document.body) document.body.classList.add('logged-in-user');
    hideBusyLayers();
    return true;
  }

  // Several legacy scripts wrap showDashboard and await unrelated initializers.
  // Never let a non-critical dashboard initializer hold a valid login hostage.
  if (typeof window.showDashboard === 'function' && !window.showDashboard.__aeBounded) {
    var originalShowDashboard = window.showDashboard;
    var boundedShowDashboard = async function () {
      var task;
      try {
        task = Promise.resolve().then(function () { return originalShowDashboard.apply(this, arguments); }.bind(this));
        await Promise.race([
          task,
          new Promise(function (resolve) { window.setTimeout(resolve, 5000); })
        ]);
      } catch (error) {
        console.warn('[AETHRION Auth Recovery] Dashboard initializer failed; using authenticated fallback.', String(error && error.message || error).slice(0, 180));
      }
      if (showAuthenticatedDashboard()) {
        // Legacy timers/guards can run after the initial dashboard promise settles.
        // Re-assert the authenticated view briefly while those old initializers drain.
        [250, 800, 1600, 3000, 6000].forEach(function (delay) {
          window.setTimeout(showAuthenticatedDashboard, delay);
        });
        return true;
      }
      hideBusyLayers();
      return false;
    };
    boundedShowDashboard.__aeBounded = true;
    window.showDashboard = boundedShowDashboard;
  }

  // The old verification handler was local to a legacy script, while the HTML calls
  // window.verifyAccount(). Expose a working public handler if it was not exported.
  if (typeof window.verifyAccount !== 'function') {
    window.verifyAccount = async function () {
      var emailField = document.getElementById('verifyEmail');
      var codeField = document.getElementById('verifyCode');
      var email = emailField ? emailField.value.trim().toLowerCase() : '';
      var code = codeField ? codeField.value.trim() : '';
      if (!email || !/^\d{6}$/.test(code)) {
        notify('Geçerli e-posta adresi ve 6 haneli doğrulama kodu girin.', 'error');
        return false;
      }
      var timeoutId;
      try {
        if (!window.Parse || !window.Parse.Cloud) throw new Error('Kimlik doğrulama servisi hazır değil. Sayfayı yenileyin.');
        var result = await Promise.race([
          window.Parse.Cloud.run('verifyUser', { email: email, code: code }),
          new Promise(function (_, reject) { timeoutId = window.setTimeout(function () { reject(new Error('Doğrulama sunucusu 15 saniye içinde yanıt vermedi. Tekrar deneyin.')); }, 15000); })
        ]);
        if (!result || result.success !== true) throw new Error((result && result.error) || 'Doğrulama başarısız.');
        notify('Hesabınız doğrulandı. Şimdi giriş yapabilirsiniz.', 'success');
        if (typeof window.switchTab === 'function') window.switchTab('login');
        return true;
      } catch (error) {
        notify('Doğrulama tamamlanamadı: ' + String(error && error.message || error), 'error');
        return false;
      } finally {
        if (timeoutId) window.clearTimeout(timeoutId);
        hideBusyLayers();
      }
    };
  }

  // A stuck/failed async path must always release the loading layer and buttons.
  window.addEventListener('unhandledrejection', function () { window.setTimeout(hideBusyLayers, 0); });
  window.addEventListener('error', function () { window.setTimeout(hideBusyLayers, 0); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      var overlay = document.getElementById('aeAuthProgressOverlay');
      if (overlay && overlay.classList.contains('is-visible')) {
        // The active handler owns the actual operation; only release stale overlays.
        window.setTimeout(function () {
          if (overlay && overlay.classList.contains('is-visible')) hideBusyLayers();
        }, 36000);
      }
    }
  });
  window.setTimeout(function () {
    try { if (window.Parse && window.Parse.User && window.Parse.User.current()) showAuthenticatedDashboard(); }
    catch (_) {}
  }, 0);

  // Last-loaded reliable email/password flow. This deliberately lives in the
  // hotfix file so legacy UI wrappers cannot leave auth buttons permanently busy.
  function field(id){return document.getElementById(id)}
  function value(id){var e=field(id);return e?String(e.value||'').trim():''}
  function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
  function authTab(tab){
    try{if(typeof window.switchTab==='function')window.switchTab(tab)}catch(_){}
    [['login','formLogin'],['register','formRegister'],['verify','formVerify']].forEach(function(x){var e=field(x[1]);if(e)e.style.display=x[0]===tab?'block':'none'});
    var modal=field('authModal');if(modal){modal.style.display='flex';modal.setAttribute('aria-hidden','false')}
    if(tab==='verify'){var email=value('rEmail')||value('lEmail')||value('verifyEmail');if(field('verifyEmail')&&email)field('verifyEmail').value=email.toLowerCase()}
  }
  function releaseAuth(){hideBusyLayers();var e=field('aeAuthProgressOverlay');if(e){e.classList.remove('is-visible');e.setAttribute('aria-hidden','true')}}

  // Successful sign-in transition: lock the auth UI before mounting the full-screen film.
  function prepareLoginVideoStage(){
    var auth=field('authModal'),main=field('mainSite');
    if(auth){auth.classList.remove('open');auth.style.setProperty('display','none','important');auth.style.setProperty('visibility','hidden','important');auth.setAttribute('aria-hidden','true');}
    if(main)main.style.setProperty('display','none','important');
    ['aeAuthProgressOverlay','aethrionAuthBusyOverlay'].forEach(function(id){
      var node=field(id);if(node){node.classList.remove('is-visible');node.style.setProperty('display','none','important');node.setAttribute('aria-hidden','true');}
    });
    document.body.classList.add('aethrion-login-transition');
    document.body.style.setProperty('overflow','hidden','important');
  }
  function finishLoginVideoStage(){
    document.body.classList.remove('aethrion-login-transition');
    document.body.style.removeProperty('overflow');
  }
  // Original 12-second AETHRION film + source audio.
  function playLoginSuccessVideo(){
    return new Promise(function(resolve){
      var overlay=document.createElement('div');
      overlay.id='aethrionLoginVideoTransition';
      overlay.setAttribute('role','status');
      overlay.setAttribute('aria-label','AETHRION hesabınız hazırlanıyor');
      overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#010705;display:flex;align-items:center;justify-content:center;overflow:hidden;isolation:isolate;';
      var video=document.createElement('video');
      video.src='https://resource2.heygen.ai/videos/4f032b455b6242598697ec916ed04dd0/4f032b455b6242598697ec916ed04dd0/01a1b6af-f859-7e24-9e1b-f630ca0d1e8f.mp4';
      video.autoplay=true;video.playsInline=true;video.setAttribute('playsinline','');video.preload='auto';video.controls=false;
      video.muted=false;video.volume=1;
      video.style.cssText='width:100%;height:100%;object-fit:contain;background:#010705;';
      var shade=document.createElement('div');
      shade.style.cssText='position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(transparent,rgba(5,13,12,.82));pointer-events:none;';
      var label=document.createElement('div');
      label.textContent='AETHRION · HESABINIZ HAZIRLANIYOR';
      label.style.cssText='position:absolute;left:24px;bottom:48px;color:#fff;font:600 12px/1.4 Arial,sans-serif;letter-spacing:2px;text-shadow:0 1px 8px #050d0c;';
      var track=document.createElement('div');
      track.style.cssText='position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.18);overflow:hidden;';
      var fill=document.createElement('div');
      fill.style.cssText='height:100%;width:0;background:linear-gradient(90deg,#5be0d3,#00ad7e,#fff);box-shadow:0 0 14px rgba(91,224,211,.8);transition:width .08s linear;';
      track.appendChild(fill);
      var sound=document.createElement('button');
      sound.type='button';sound.textContent='Sesi Aç';
      sound.style.cssText='position:absolute;top:22px;right:22px;padding:11px 16px;border:1px solid rgba(255,255,255,.45);border-radius:999px;background:rgba(5,13,12,.58);color:#fff;font:600 13px Arial;cursor:pointer;display:none;';
      sound.addEventListener('click',function(){video.muted=false;video.volume=1;video.play().catch(function(){});sound.style.display='none';});
      overlay.appendChild(video);overlay.appendChild(shade);overlay.appendChild(label);overlay.appendChild(track);overlay.appendChild(sound);
      document.body.appendChild(overlay);
      var started=0,done=false,timer=null,raf=null,fallbackTimer=null;
      function cleanup(){if(done)return;done=true;if(timer)clearTimeout(timer);if(fallbackTimer)clearTimeout(fallbackTimer);if(raf)cancelAnimationFrame(raf);video.pause();overlay.remove();resolve(true);}
      function tick(){
        if(done||!started)return;
        var elapsed=Math.min(12000,Date.now()-started);
        fill.style.width=(elapsed/12000*100).toFixed(2)+'%';
        if(elapsed>=12000){cleanup();return;}
        raf=requestAnimationFrame(tick);
      }
      function beginPlaybackClock(){if(started||done)return;started=Date.now();if(fallbackTimer)clearTimeout(fallbackTimer);raf=requestAnimationFrame(tick);timer=setTimeout(cleanup,12000);}
      // Autoplay/decoder promises can remain pending indefinitely on some browsers.
      // Never keep a valid login locked behind an unavailable transition video.
      fallbackTimer=setTimeout(cleanup,15000);
      video.addEventListener('playing',beginPlaybackClock,{once:true});
      video.addEventListener('ended',function(){
        var remaining=12000-(Date.now()-started);
        if(remaining<=0)cleanup();else timer=setTimeout(cleanup,remaining);
      },{once:true});
      video.addEventListener('error',function(){
        console.error('[AETHRION] Login transition video could not be loaded.');
        cleanup();
      },{once:true});
      var playPromise=video.play();
      if(playPromise&&typeof playPromise.catch==='function'){
        playPromise.catch(function(){
          video.muted=true;
          sound.style.display='block';
          video.play().catch(function(){cleanup();});
        });
      }
      // The 12-second progress clock begins only when the browser confirms playback.
    });
  }
  window.handleRegister=async function(){
    var name=value('rName'),email=value('rEmail').toLowerCase(),displayName=value('rUsername'),pass=value('rPass'),pass2=value('rPass2');
    if(!name||!displayName||!validEmail(email)||pass.length<8){notify('Ad soyad, kullanıcı adı, geçerli e-posta ve en az 8 karakterli şifre girin.','error');return false}
    if(pass!==pass2){notify('Şifreler eşleşmiyor.','error');return false}
    if((field('registerTermsCheck')&&!field('registerTermsCheck').checked)||(field('registerPrivacyCheck')&&!field('registerPrivacyCheck').checked)){notify('Kullanıcı sözleşmesini ve gizlilik politikasını kabul edin.','warning');return false}
    if(!window.Parse||!window.Parse.User||!window.Parse.Cloud){notify('Hesap servisi hazır değil. Sayfayı yenileyip tekrar deneyin.','error');return false}
    try{
      var user=new window.Parse.User();
      user.set('username',email);user.set('password',pass);user.set('email',email);user.set('name',name);user.set('displayUsername',displayName);user.set('role','user');user.set('plan','free');user.set('isVerified',false);
      await user.signUp();
      var mailSent=false,mailError='';
      try{
        var timer;
        var sent=await Promise.race([window.Parse.Cloud.run('resendAccountVerification',{email:email}),new Promise(function(_,reject){timer=window.setTimeout(function(){reject(new Error('E-posta servisi zaman aşımına uğradı.'))},15000)})]);
        if(timer)window.clearTimeout(timer);mailSent=!!(sent&&sent.success===true);if(!mailSent)mailError=(sent&&sent.error)||'E-posta sağlayıcısı gönderimi onaylamadı';
      }catch(e){mailError=String(e&&e.message||e)}
      try{await window.Parse.User.logOut()}catch(_){}
      authTab('verify');
      notify(mailSent?'Hesabınız oluşturuldu. 6 haneli doğrulama kodu e-posta adresinize gönderildi. Gelen kutunuzda görünmüyorsa spam veya gereksiz e-posta klasörünü kontrol edin.':'Hesabınız oluşturuldu; doğrulama e-postası gönderilemedi. “Yeni Kod Gönder” seçeneğini deneyin. '+mailError.slice(0,140),mailSent?'success':'warning');
      return true;
    }catch(e){
      var msg=String(e&&e.message||e);
      if(/username.*taken|already taken|email.*taken|already exists/i.test(msg))msg='Bu e-posta ile hesap zaten kayıtlı olabilir. Giriş yapmayı veya şifre sıfırlamayı dene.';
      notify('Kayıt tamamlanamadı: '+msg,'error');return false;
    }finally{releaseAuth()}
  };
  window.handleLogin=async function(){
    var email=value('lEmail').toLowerCase(),pass=value('lPass');
    if(!validEmail(email)||!pass){notify('Geçerli e-posta ve şifreni gir.','error');return false}
    if(field('loginTermsCheck')&&!field('loginTermsCheck').checked){notify('Devam etmek için Kullanıcı Sözleşmesi’ni kabul et.','warning');return false}
    if(field('loginPrivacyCheck')&&!field('loginPrivacyCheck').checked){notify('Devam etmek için Gizlilik Politikası’nı kabul et.','warning');return false}
    if(!window.Parse||!window.Parse.User||!window.Parse.Cloud){notify('Hesap servisi hazır değil. Sayfayı yenileyip tekrar dene.','error');return false}
    if(window.__aethrionLoginInFlight){notify('Giriş isteğin zaten işleniyor. Lütfen bekle.','warning');return false}
    window.__aethrionLoginInFlight=true;
    try{
      var user=null,directError=null,cloudResult=null;
      // First use the Parse browser login. Older accounts with a non-email username
      // are resolved by the server fallback below.
      try{
        user=await authWithTimeout(window.Parse.User.logIn(email,pass),12000,'AETHRION direct login timeout');
      }catch(e){directError=e}
      if(!user){
        cloudResult=await authWithTimeout(
          window.Parse.Cloud.run('aethrionLoginWithEmail',{email:email,password:pass}),
          15000,
          'AETHRION email login Cloud Code timeout'
        );
        if(cloudResult&&cloudResult.code==='EMAIL_NOT_VERIFIED'){
          authTab('verify');
          if(field('verifyEmail'))field('verifyEmail').value=email;
          notify(cloudResult.error||'Hesabını e-posta koduyla doğrulamalısın.','warning');
          return false;
        }
        if(!cloudResult||cloudResult.success!==true||!cloudResult.sessionToken){
          throw new Error((cloudResult&&cloudResult.error)||String(directError&&directError.message||'E-posta veya şifre hatalı.'));
        }
        try{
          user=await authWithTimeout(window.Parse.User.become(cloudResult.sessionToken),10000,'AETHRION session restore timeout');
        }catch(sessionError){
          try{user=window.Parse.User.current()}catch(_){}
          if(!user)throw sessionError;
        }
      }
      if(!user)throw new Error('Sunucu oturum oluşturmadı.');
      if(user.get('isBanned')===true){
        try{await window.Parse.User.logOut()}catch(_){}
        throw new Error('Bu hesap devre dışı bırakılmış. Destek ekibiyle iletişime geçin.');
      }
      var pendingCode=String(user.get('verificationCode')||'');
      if(user.get('isVerified')===false&&user.get('emailVerified')!==true&&pendingCode){
        try{await window.Parse.User.logOut()}catch(_){}
        authTab('verify');
        if(field('verifyEmail'))field('verifyEmail').value=email;
        notify('Hesap henüz doğrulanmamış. E-postandaki kodu gir veya yeni kod iste.','warning');
        return false;
      }
      // Parse v6 may resolve the login promise before the local current-user cache
      // is readable on some storage adapters. Rehydrate from the returned session.
      var current=null;
      try{current=window.Parse.User.current()}catch(_){}
      if(!current&&user&&typeof user.getSessionToken==='function'){
        var token=user.getSessionToken();
        if(token){
          try{current=await authWithTimeout(window.Parse.User.become(token),7000,'AETHRION local session persistence timeout')}catch(_){}
        }
      }
      if(!current)throw new Error('Giriş yanıtı alındı ancak oturum tarayıcıya kaydedilemedi. Çerez/depolama ayarlarını kontrol edip tekrar deneyin.');
      user=current;
      window.currentUser=user;
      // Do not reveal the account panel until the complete 12-second transition has played.
      prepareLoginVideoStage();
      await playLoginSuccessVideo();
      finishLoginVideoStage();
      function revealDashboard(){
        var auth=field('authModal'),main=field('mainSite'),dash=field('dashboardArea');
        if(!dash)return false;
        if(auth){auth.classList.remove('open');auth.style.setProperty('display','none','important');auth.setAttribute('aria-hidden','true')}
        if(main)main.style.setProperty('display','none','important');
        dash.style.setProperty('display','block','important');
        dash.style.setProperty('visibility','visible','important');
        dash.style.setProperty('opacity','1','important');
        dash.style.setProperty('pointer-events','auto','important');
        document.body.classList.add('logged-in-user','aethrion-authenticated');
        hideBusyLayers();
        // The v6 app.js listener owns workspace creation. Do not invoke legacy welcome/dashboard handlers.
        try{window.dispatchEvent(new CustomEvent('aethrion:authenticated',{detail:{user:user}}))}catch(_){}
        return true;
      }
      if(!revealDashboard())throw new Error('Dashboard alanı sayfada bulunamadı. Arayüz dosyalarını kontrol edin.');
      notify('Giriş başarılı. AETHRION çalışma alanın açıldı.','success');
      return true;
    }catch(e){
      notify('Giriş tamamlanamadı: '+String(e&&e.message||e),'error');
      return false;
    }finally{window.__aethrionLoginInFlight=false;finishLoginVideoStage();releaseAuth()}
  };
  window.verifyAccount=async function(){
    var email=value('verifyEmail').toLowerCase(),code=value('verifyCode');
    if(!validEmail(email)||!/^\d{6}$/.test(code)){notify('Geçerli e-posta ve 6 haneli doğrulama kodu gir.','error');return false}
    try{
      var result=await window.Parse.Cloud.run('verifyUser',{email:email,code:code});
      if(!result||result.success!==true)throw new Error((result&&result.error)||'Kod doğrulanamadı.');
      authTab('login');if(field('lEmail'))field('lEmail').value=email;
      notify('E-posta doğrulandı. Şimdi giriş yapabilirsin.','success');return true
    }catch(e){notify('Doğrulama başarısız: '+String(e&&e.message||e),'error');return false}
    finally{releaseAuth()}
  };
  window.resendAccountVerification=async function(){
    var email=(value('verifyEmail')||value('rEmail')).toLowerCase();
    if(!validEmail(email)){notify('Önce doğrulanacak e-posta adresini gir.','error');return false}
    try{
      var result=await window.Parse.Cloud.run('resendAccountVerification',{email:email});
      if(!result||result.success!==true)throw new Error((result&&result.error)||'Kod gönderilemedi.');
      notify('E-posta gönderildi. 6 haneli doğrulama kodunu e-posta kutunuzdan alın. Gelen kutunuzda görünmüyorsa spam veya gereksiz e-posta klasörünü kontrol edin.','success');return true
    }catch(e){notify('Kod gönderilemedi: '+String(e&&e.message||e),'error');return false}
    finally{releaseAuth()}
  };

})(window, document);
