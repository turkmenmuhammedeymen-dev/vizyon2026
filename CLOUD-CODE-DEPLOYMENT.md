# Back4App Cloud Code Deployment

## Deployment sequence
1. Open the AETHRION application in Back4App.
2. Upload all runtime files into the same Back4App Cloud Code directory, preserving their names:
   - `back4app/main.js` as `main.js`
   - `back4app/emsyllis-identity.js` as `emsyllis-identity.js`
   - `back4app/aethrion-suite.js` as `aethrion-suite.js`
   - `back4app/aethrion-secure.js` as `aethrion-secure.js`
   - `back4app/aethrion-extras.js` as `aethrion-extras.js` (desktop download Cloud Function is defined here)
   - `back4app/aethrion-hud.js` as `aethrion-hud.js`
   - `back4app/aethrion-social.js` as `aethrion-social.js`
3. Deploy Cloud Code and inspect startup logs for syntax, missing-module or initialization errors. The identity bridge and suite are optional at startup, but their features require their files to be present.
4. Verify email/password registration, verification email delivery and code verification, Google/Facebook sign-in, AI chat, translation, file analysis and API-key workflows.
5. Confirm server-side role checks, rate limits and feature permissions remain active.

## Desktop download hotfix deployment
After changing `back4app/aethrion-extras.js`, upload the current file together with `main.js` to the same Back4App Cloud Code directory and deploy Cloud Code. The browser's `aethrionDesktopDownload` call is served by this Cloud Function; committing the file to GitHub or deploying the website to Vercel does not update the running Back4App Cloud Code. Verify all five platform values: `Windows`, `Windows32`, `Windows7`, `Windows7-32`, and `Pardus`.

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

## JARVIS · MARK II (aeHudNews / aeHudMarkets)
- `back4app/aethrion-hud.js` iki işlev tanımlar: `aeHudNews` (27 beyaz listeli RSS kaynağı; yanıt `sources: {reachable,total}` ile ulaşılabilir kaynak sayısını dürüstçe bildirir; kategori `genel|dunya|teknoloji|hepsi`) ve `aeHudMarkets` (TCMB today.xml + önceki iş günü; USD/EUR/GBP ve değişim %).
- Yeni ortam değişkeni gerekmez. Kullanıcıdan URL kabul edilmez. Back4App'e `main.js` + `aethrion-hud.js` elle yüklenip Deploy edilmelidir.
- Videoda/müzikte yalnızca doğrulanmış 11 karakterli YouTube kimliği iframe olur; radyo yalnızca https.


## Model selector / provider routing correction (2026-12-27)

- The seven NVIDIA selector IDs in `index.html` are mirrored exactly in `back4app/main.js`, including `qwen/qwen2.5-coder-32b-instruct`. This prevents a selector choice from being treated as an unknown model and silently skipped.
- Explicit model selection is strict: if the selected provider fails, Cloud Code returns an error naming that selected model instead of silently returning a different provider's answer. Use Auto mode to enable provider fallback/racing.
- The 13 Ollama model tags are separate from the Hugging Face Space model. The public Space currently serves its own Qwen2.5-1.5B-Instruct endpoint; it does not host the full 13-model Ollama list.
- Deployment verification still requires an actual chat test and checking the returned provider/model metadata or Cloud Code logs.

## VİZYON Ollama — Hugging Face ZeroGPU token

- The current `back4app/main.js` reads `HF_TOKEN` through the central config resolver. A private Back4App Cloud Code environment variable named `HF_TOKEN` is preferred; the legacy Parse Config key `HF_TOKEN` is also read for compatibility.
- It sends the token only to the Hugging Face Space in the `X-HF-Authorization: Bearer ...` header on both Gradio queue submission and result polling. The token is never sent to the browser and must not be committed to GitHub or pasted into logs.
- After changing Cloud Code or the secret, deploy/restart Back4App Cloud Code, then test an actual AI message. Check logs for `Missing configuration key: HF_TOKEN` or `VİZYON Space submit/poll HTTP` errors. A successful Cloud Code deploy alone does not prove inference works.
- HF token authentication attributes ZeroGPU use to that Hugging Face account; it does not replenish exhausted quota or make usage unlimited. Current Space endpoint and quota details: https://huggingface.co/docs/hub/spaces-api-endpoints

## VİZYON Ollama — AETHRION AI and API provider
The Cloud Code now attempts the public VİZYON Ollama Space first for the existing `aethrionChat`, `superAI`, and `aethrionApiRest` paths. Existing configured provider fallbacks remain if the Space is asleep, unavailable, or returns an invalid response. Set optional Back4App Cloud Code Environment Variable `VIZYON_OLLAMA_SPACE_URL` to another Space URL; default is `https://vizyon2027-vizyon-ollama.hf.space`. No tunnel is required for this public HTTPS Space.

After uploading/deploying the updated Cloud Code bundle, test:
- AETHRION AI chat on the live site in Turkish, English, and at least two other languages.
- API calls using the existing AETHRION API key workflow with `lang` set to `tr`, `en`, and additional ISO language codes.
- Cloud Code logs for `[superAI] VİZYON Space unavailable`; if it appears, the previous provider fallback may have answered instead.

The Back4App Parse App ID and JavaScript Key are public client configuration, not the Space secret; they do not belong in the Ollama repository or server-side AI provider credentials. Never expose the Parse Master Key or HF token.

## Model yönlendirme denetimi (strict routing)

- `superAI`: manuel seçilen model yalnızca kendisi çağrılır; hata olursa gerçek hata (`error:true`, `errorClass`: timeout/quota/auth/invalid/unavailable/blocked) döner ve başka modelin yanıtı seçili gibi gösterilmez. Bilinmeyen model kimliği sessizce Otomatik'e düşmez.
- Özel mod: yalnızca yerel Ollama/AETHRION-LLM; dış sağlayıcı seçimi `blocked` döner, HF Space ve bulut asla çağrılmaz.
- Otomatik akıllı yönlendirme tercihi (`_autoRouted`) başarısız olursa normal otomatik yedek akışa geçer.
- Yanıt metaverisi: `provider`, `model`, `requestedModel`, `fallback`, `fallbackReason`, `routing`, `durationMs`, `private`. Loglarda yalnızca sağlayıcı/model/süre/hata sınıfı yer alır.
- Yüklenecek dosya: `back4app/main.js`. Config/env anahtar adları: HF_TOKEN, VIZYON_OLLAMA_SPACE_URL, NVIDIA_API_KEY, COLAB_LLAMA_URL, COLAB_LLAMA_TOKEN, GROQ_KEY, GEMINI_KEY, DEEPSEEK_KEY, CEREBRAS_KEY, OPENROUTER_KEY, COHERE_KEY, OPENAI_KEY.
- Frontend: `aethrion-core.js` + `index.html` dağıtımı gerekir (Vercel otomatik).
