# AETHRION — Intelligence Without Limits

AETHRION is a browser-based AI and productivity ecosystem deployed on Vercel from this GitHub repository.

## Main areas
- AETHRION AI conversational assistant and AETHRION JARVIS task-planning mode
- Browser-supported voice input and speech output where available and permitted
- AI model catalogue and AETHRION API documentation
- 3D Studio, code editor, video tools and learning resources
- Community, projects, team collaboration, account and security pages
- Turkish-first interface with responsive desktop and mobile layouts

## SEO structured data
The homepage's primary, crawlable JSON-LD graph is embedded in the root index.html. It describes AETHRION as an organization, website and software application, including its AI, voice-assistant, developer, team and creative-productivity areas. The JARVIS page is represented separately, without claiming that desktop control or autonomous external actions are enabled.

The external aethrion-schema.js is a fallback only: it detects an existing AETHRION Organization graph and does not append a duplicate graph. The GitHub Actions workflow .github/workflows/activate-aethrion-schema.yml ensures the fallback loader is referenced by the homepage if the tag is missing.

## Deployment layout
The repository uses the root as the Vercel static site root. There is no public/ directory. HTML, CSS, JavaScript, SVG, JSON and policy pages live at the root or under api/.

## Access policy
Authentication, account roles, rate limits and feature permissions remain governed by existing account and server-side authorization checks.

## Back4App deployment
Deploy the complete `back4app/` Cloud Code bundle, not `main.js` alone: upload `back4app/main.js` as Cloud Code `main.js` and keep every required sibling module (including `aethrion-extras.js`, `aethrion-suite.js`, `aethrion-secure.js`, `aethrion-hud.js` and `aethrion-social.js`) in the same Cloud Code root so `require('./...')` resolves. For the desktop vision fallback update, `back4app/aethrion-extras.js` is the changed runtime file. Then deploy Cloud Code. Keep all production API credentials in private server-side environment variables. Legacy function names are retained, including vizyonAlChat, vizyonAlScreenRead, vizyonAlLiveScreenStream, vizyonAlFileAnalyze, kocChat, getKocHistory, shareKocConversation, createAethrionApiKey, createVideoClip, generate3DWithHF, sendFounderMessage and smartTranslate.

## Validation
GitHub Actions runs JavaScript syntax checks on the Cloud Code and browser security guard. Passing syntax checks do not replace live tests of login, AI providers, file analysis, rate limits, and VPN/proxy detection.

## AETHRION Kumanda: remote operation and Wake-on-LAN

- The phone PWA sends commands over authenticated HTTPS to Back4App Cloud Code. The desktop agent initiates outbound HTTPS polling, so ordinary remote operation does not require a public PC IP address or router port forwarding.
- Keep the desktop agent running for remote commands and AI screen tasks. On the PC, run `uzak-kontrol-hazirla` once and approve locally to pre-authorize the bounded screen/mouse/keyboard/app scopes for unattended use. Terminal/shell and power operations remain separately gated. Revoke with `uzak-kontrol-kapat`.
- To wake a powered-down target from outside its LAN, select an online AETHRION agent on that same LAN as the relay. On the relay, run `wol-izin <TARGET-MAC>` locally and choose the permanent-allow option (A) for that exact MAC. The phone then sends `uyandir <TARGET-MAC>` through the cloud queue to the relay. The target NIC, Ethernet link, BIOS/UEFI and standby power must support WOL; otherwise use a router's supported WOL feature or a suitable always-on LAN relay.
- A MAC address alone cannot wake a device over the public internet. If the target is fully disconnected from standby power, software cannot power it on.
- Current remote operation is queued commands, AI-guided screen actions and activity updates; it is not yet a continuous low-latency live desktop video stream. Do not advertise it as a full remote-desktop streaming session until a WebRTC/TURN transport and end-to-end tests are delivered.

## AETHRION AI and JARVIS
- AETHRION AI is the standard conversational assistant.
- AETHRION JARVIS is a separate task-assistant mode with browser-based voice input/output where supported.
- The current frontend uses the existing vizyonAlChat Cloud Code function. Full screen streaming, desktop control, web/tool automation, persistent project memory and advanced agent orchestration require separate backend/provider work; they are not claimed as live in this frontend phase.
- The role policy and release checklist are in docs/ROLE-ACCESS-MATRIX.md and docs/RELEASE-AND-REGRESSION-CHECKLIST.md.
- See docs/AETHRION-ECOSYSTEM-JARVIS.md for the implementation contract.


## AETHRION AI Workforce

The 62-role specialist workforce and its current execution boundaries are documented in [AETHRION repository audit and workforce delivery status](docs/AETHRION-REPO-AUDIT-AND-WORKFORCE.md). The interface and authenticated specialist endpoints are present on the feature branch; external tool execution remains a separately gated integration task.


## EMSYLLIS ecosystem

**AETHRION is An EMSYLLIS project.** EMSYLLIS is the shared umbrella brand for AETHRION, TdevKuantum and SENTRIX. The product identity, repository ownership, deployment configuration and project-specific policies remain separate. The EMSYLLIS name is used as a project brand and does not represent a claim that a legal company has been registered.

**Brand signature:** An EMSYLLIS project · Built by EMSYLLIS.

**EMSYLLIS motto:** Beyond Every Boundary.

## AETHRION Google Apps Script mail gateway

The authenticated Google Apps Script endpoint is maintained at `apps-script/Code.gs`. It receives the JSON payload sent by `tryGoogleAppsScript()` in `back4app/main.js`, validates the shared secret, and sends the branded email through `MailApp`.

### One-time setup
1. Create/open a Google Apps Script project and copy the complete contents of `apps-script/Code.gs` into its `Code.gs` file.
2. In **Project Settings → Script Properties**, add `APPS_SCRIPT_TOKEN` with a long random secret. Optionally add `TEST_RECIPIENT_EMAIL` for the manual test function.
3. In the Apps Script editor, select and run `diagnoseAethrionMailGateway` once as the deployment owner. Complete Google's MailApp authorization prompt. The function reports only whether the token property exists and the remaining quota; it never prints the secret.
4. Deploy as **Web app**, execute as **Me**, and set access to **Anyone**. Authorize the requested MailApp permission.
5. Copy the deployed Web App URL ending in `/exec` (not `/dev`).
6. In Back4App Config or private environment configuration, set `GOOGLE_SCRIPT_URL` to that deployed URL and `APPS_SCRIPT_TOKEN` to the **exact same character-for-character secret** stored in Apps Script Script Properties. If both Back4App Config and private environment variables contain this key, ensure neither contains an older value; the private environment value takes precedence. Do not commit the token to GitHub or place it in browser code.
7. After changing the Apps Script source or Script Properties, create a **new deployment version** in Apps Script. The deployed endpoint does not automatically update from GitHub.

The gateway accepts the fields already sent by Cloud Code: `token`, `to`, `recipient`, `subject`, `html`, `text`, and `body`. The Cloud Code currently wraps messages with the AETHRION brand shell before sending; the Apps Script wrapper detects that marker to prevent duplicate branding.

`doGet` is a health check only. It does not send mail. `diagnoseAethrionMailGateway` checks Script Properties and MailApp authorization without sending a message. `testAethrionMailGateway` is optional and requires `TEST_RECIPIENT_EMAIL` in Script Properties. If the Cloud Code reports `APPS_SCRIPT_TOKEN does not match`, synchronize the exact secret in both locations and redeploy the Apps Script Web App.

