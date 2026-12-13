# Back4App Cloud Code Deployment

## Deployment sequence
1. Open the AETHRION application in Back4App.
2. Upload all runtime files into the same Back4App Cloud Code directory, preserving their names:
   - `back4app/main.js` as `main.js`
   - `back4app/emsyllis-identity.js` as `emsyllis-identity.js`
   - `back4app/aethrion-suite.js` as `aethrion-suite.js`
3. Deploy Cloud Code and inspect startup logs for syntax, missing-module or initialization errors. The identity bridge and suite are optional at startup, but their features require their files to be present.
4. Verify email/password registration, verification email delivery and code verification, Google/Facebook sign-in, AI chat, translation, file analysis and API-key workflows.
5. Confirm server-side role checks, rate limits and feature permissions remain active.

## Credential handling
Keep production API credentials in private server-side environment variables. Never commit secret values, put them in browser JavaScript, or store them in client-readable configuration. Never expose a master key in the browser.

## Verification limits
GitHub Actions syntax checks do not prove the Back4App runtime, authentication providers or external API credentials work live. Verify the runtime configuration and test the full application before production. Review privacy/KVKK disclosures against actual processing, retention, legal basis and cross-border-transfer requirements.

## AETHRION Sosyal (avatar, profil, takip, engelleme, DM)

Back4App Cloud Code'a `back4app/main.js` ile birlikte yeni `back4app/aethrion-social.js` dosyası da yüklenmelidir (aynı klasörde). `aeSocial*` işlevleri, `AeFollow`, `AeBlock`, `AeReport` sınıflarını ve `_User` korumalı alan denetimini (`role`, `plan`, `isVerified`, `isBanned`, `isFounder` istemciden değiştirilemez) kaydeder. Yüklenmezse site eski davranışa düşmez: avatar ve DM panelleri hata gösterir.
Testler: `node tests/social-server.test.js`, `node tests/browser/social-smoke.js`.

## AETHRION JARVIS Komuta Merkezi

`back4app/aethrion-hud.js` dosyasını `main.js` ile birlikte Back4App'e yükle (`aeHudNews`: beyaz listeli RSS kaynaklarından haber, 5 dk önbellek, hız sınırlı). İstemci: `aethrion-jarvis-hud.js` (özellik listesi → "JARVIS Komuta Merkezi"). Testler: `node tests/hud-server.test.js`, `node tests/browser/hud-smoke.js`.
Sınırlar: tarayıcı yerel uygulamaları açamaz (web sürümlerini yeni sekmede açar); cihaz kontrolü kullanıcının kendi HTTPS webhook'larıyla yapılır; WhatsApp mesajı yalnızca hazırlanır, kullanıcı onaylar.
