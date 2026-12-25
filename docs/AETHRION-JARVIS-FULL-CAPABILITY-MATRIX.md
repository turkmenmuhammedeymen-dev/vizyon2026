# AETHRION JARVIS — Full Capability Matrix and Delivery Contract

Status: implementation baseline and acceptance matrix. This document is not a claim that every item is already live.

## Matrix accounting note — 2026-11-08

The historical delivery baseline refers to **249 JARVIS acceptance criteria**. The current A–Q Markdown file contains **263 checkbox entries** (199 in A–M and 64 in N–Q). That 14-entry difference is a traceability discrepancy; it is not permission to remove or silently renumber requirements. Keep all 263 entries until each is mapped to the historical baseline or identified as additive. The current non-video implementation pass leaves video rendering/publishing criteria deferred and does not mark them complete.

## Non-negotiable delivery rules
- Preserve existing AETHRION AI, all 28-model routing, login/register, account roles, quotas, AETHRION API, Coach, Academy, 3D Studio, video tools, teams, legal pages, and legacy global function names.
- Keep Tdev2027 and SENTRIX repositories untouched.
- Never put provider credentials, refresh tokens, session secrets, or desktop-control secrets in browser code or Git history.
- Do not copy source code from projects whose licenses do not permit the intended use. Reimplement compatible interfaces where needed.
- Every capability must be labelled as live, limited, unavailable, or awaiting external configuration. No fake success states.
- A browser-only site cannot safely or reliably control the whole operating system. OS control requires a separately installed, authenticated local companion.
- External/irreversible actions require an explicit user confirmation and a visible audit record.
- Keep the existing production main branch unchanged until the feature branch passes static, security, integration, and preview tests.

## A. Voice, conversation and identity
- [ ] A01 Turkish speech recognition with language selection.
- [ ] A02 Multilingual speech recognition.
- [ ] A03 Natural speech output with configurable voice.
- [ ] A04 Low-latency full-duplex conversation provider adapter.
- [ ] A05 Interrupt speech output immediately.
- [ ] A06 Barge-in while the assistant is speaking.
- [ ] A07 Push-to-talk mode.
- [ ] A08 Explicitly enabled wake-word mode; no hidden always-on microphone.
- [ ] A09 Visible microphone/camera activity indicators.
- [ ] A10 Permission-denied and unsupported-browser fallbacks.
- [ ] A11 Text-only fallback for every voice action.
- [ ] A12 Conversation transcript and speaker labels.
- [ ] A13 Conversation export and user-controlled deletion.
- [ ] A14 Voice response setting persisted to the signed-in account.
- [ ] A15 Voice latency, provider, and failure telemetry without transcript leakage.

## B. Visual identity and live presence
- [ ] B01 Premium AETHRION holographic/orb identity.
- [ ] B02 Idle, listening, thinking, speaking, acting, paused, and error states.
- [ ] B03 Audio-reactive waveform based on actual audio amplitude.
- [ ] B04 Speech-synchronized avatar/lip movement where a supported renderer is configured.
- [ ] B05 Captions synchronized with speech.
- [ ] B06 Responsive desktop/tablet/mobile layout.
- [ ] B07 Reduced-motion and high-contrast support.
- [ ] B08 Accessible keyboard and screen-reader controls.
- [ ] B09 Minimized, expanded, and full-screen modes.
- [ ] B10 Connection/provider status with honest capability indicators.

## C. Memory and personalization
- [ ] C01 Per-user conversation memory with explicit opt-in.
- [ ] C02 Separate short-term session context and long-term memory.
- [ ] C03 Project-scoped memory with ownership checks.
- [ ] C04 Searchable memory retrieval with source/provenance.
- [ ] C05 User can inspect, edit, and delete memory entries.
- [ ] C06 Memory retention limits and expiry.
- [ ] C07 Sensitive data excluded unless the user explicitly asks to store it and policy permits.
- [ ] C08 Memory isolation between accounts and teams.
- [ ] C09 Memory export and account deletion integration.
- [ ] C10 Memory retrieval tests for cross-user leakage.

## D. Reasoning, planning and multi-agent orchestration
- [ ] D01 Separate normal, deep, agent, and developer modes.
- [ ] D02 Structured task-intent classification.
- [ ] D03 Multi-step plans with explicit steps and dependencies.
- [ ] D04 User preview before any consequential action.
- [ ] D05 Pause, resume, cancel, and retry controls.
- [ ] D06 Specialist agents for research, coding, files, media, learning, and operations.
- [ ] D07 Agent-to-agent handoff with bounded context.
- [ ] D08 Shared task state and event timeline.
- [ ] D09 Tool schema validation and strict argument allowlists.
- [ ] D10 Retry policy, timeout budget, and circuit breakers.
- [ ] D11 Provider fallback with capability-aware routing.
- [ ] D12 Cost, latency, and quota-aware model selection.
- [ ] D13 No claiming task completion until an external result is verified.
- [ ] D14 Human approval gates for sensitive actions.
- [ ] D15 Recovery after browser refresh or network interruption.

## E. Browser, web research and search
- [ ] E01 Search provider abstraction (SerpAPI/Google CSE or approved alternative).
- [ ] E02 Multi-query research with deduplication.
- [ ] E03 Source citations, timestamps, and confidence labels.
- [ ] E04 Open and summarize public pages.
- [ ] E05 Extract tables and structured public information.
- [ ] E06 Search within user-provided domains.
- [ ] E07 Browser automation through an approved browser agent.
- [ ] E08 Chrome support through an explicit extension or companion.
- [ ] E09 Firefox support through an explicit extension or companion.
- [ ] E10 Edge support through an explicit extension or companion.
- [ ] E11 Safari support where platform APIs allow.
- [ ] E12 Tabs, navigation, and page context with user permission.
- [ ] E13 Form filling with review-before-submit.
- [ ] E14 Download handling with file-type and malware safeguards.
- [ ] E15 Prompt-injection isolation for webpage and document content.
- [ ] E16 Domain allowlists/blocklists and per-task browser scope.
- [ ] E17 No bypass of login, paywall, CAPTCHA, or access controls.

## F. Screen, camera and perception
- [ ] F01 User-selected screenshot analysis.
- [ ] F02 Explicit screen-share session with visible stop button.
- [ ] F03 Live screen frame sampling with rate/size limits.
- [ ] F04 OCR and UI element understanding.
- [ ] F05 Image understanding and visual question answering.
- [ ] F06 Optional camera analysis after a separate permission grant.
- [ ] F07 Camera/microphone state indicators and immediate revocation.
- [ ] F08 No background recording.
- [ ] F09 Redaction of passwords, payment fields, and sensitive regions.
- [ ] F10 Vision results linked to the frame/time they describe.

## G. Desktop and operating-system companion
- [ ] G01 Signed Windows companion installer.
- [ ] G02 macOS companion package and notarization plan.
- [ ] G03 Linux package and supported desktop matrix.
- [ ] G04 Pairing code and short-lived authenticated device session.
- [ ] G05 Device revocation and session kill switch.
- [ ] G06 Least-privilege action broker.
- [ ] G07 App launch and window focus with confirmation where appropriate.
- [ ] G08 Clipboard read/write only with explicit permission.
- [ ] G09 File operations restricted to user-approved folders.
- [ ] G10 Keyboard/mouse automation behind per-session approval.
- [ ] G11 No arbitrary shell execution from model text.
- [ ] G12 Sandboxed command runner with command allowlist.
- [ ] G13 System settings changes require explicit confirmation.
- [ ] G14 Shutdown/restart require a second confirmation.
- [ ] G15 Screen capture only during a visible active session.
- [ ] G16 Local audit log and emergency stop.
- [ ] G17 Companion update verification and signed releases.
- [ ] G18 Offline mode and reconnect behavior.
- [ ] G19 Device health and capability reporting.
- [ ] G20 Tests on real Windows/macOS/Linux devices.

## H. Files, coding and developer tools
- [ ] H01 Existing AETHRION file analysis preserved.
- [ ] H02 PDF, image, audio, video, text, CSV, JSON, DOCX and XLSX adapters.
- [ ] H03 File size/type validation and safe parsing.
- [ ] H04 User-selected folder access only.
- [ ] H05 Create/edit files with diff preview.
- [ ] H06 Never overwrite without backup and confirmation.
- [ ] H07 Code explanation and repository-aware Q&A.
- [ ] H08 Claude Code/Codex/OpenCode adapter where user credentials and licenses permit.
- [ ] H09 Isolated test execution.
- [ ] H10 Syntax, lint, unit, and integration test reporting.
- [ ] H11 Git status/diff/branch/commit workflow with user approval.
- [ ] H12 Secret scanning before commit.
- [ ] H13 Rollback plan for every automated repository change.
- [ ] H14 No direct production deploy without explicit approval.

## I. Media and creative workflows
- [ ] I01 Video asset inventory and metadata.
- [ ] I02 Speech-to-text with timestamps.
- [ ] I03 Scene/shot detection.
- [ ] I04 Duplicate and near-duplicate detection.
- [ ] I05 Editing decision list with user preview.
- [ ] I06 FFmpeg render pipeline with bounded resource usage.
- [ ] I07 Captions/subtitles and language selection.
- [ ] I08 Music and sound mix with licensed assets.
- [ ] I09 Export presets and output verification.
- [ ] I10 Image generation provider adapter.
- [ ] I11 3D generation provider adapter.
- [ ] I12 AETHRION Create, 3D Studio, and existing video features remain intact.
- [ ] I13 No fabricated claim that a provider produced an asset.

## J. Mobile, notifications and cross-device
- [ ] J01 Mobile web experience.
- [ ] J02 Device pairing and revocation.
- [ ] J03 Remote task submission.
- [ ] J04 Task progress and result notifications.
- [ ] J05 Push notifications where browser/platform permission exists.
- [ ] J06 Cross-device conversation continuity.
- [ ] J07 Lost-device session revocation.
- [ ] J08 Mobile-to-desktop handoff with explicit confirmation.
- [ ] J09 No silent remote access to camera, microphone, or files.

## K. Integrations and social platforms
- [ ] K01 Modular connector registry.
- [ ] K02 MCP client with per-tool permissions.
- [ ] K03 Telegram connector.
- [ ] K04 WhatsApp connector only through approved official APIs.
- [ ] K05 Discord connector.
- [ ] K06 Slack connector.
- [ ] K07 Email connector with send confirmation.
- [ ] K08 Calendar connector with event review.
- [ ] K09 Google Drive/Dropbox/OneDrive connectors where authorized.
- [ ] K10 YouTube public research and creator APIs where authorized.
- [ ] K11 Instagram/Meta official API integration where eligible.
- [ ] K12 TikTok official API integration where eligible.
- [ ] K13 Social post draft, preview, and explicit publish confirmation.
- [ ] K14 Respect platform terms, rate limits, privacy, and age requirements.
- [ ] K15 Connector token storage server-side and revocable.

## L. Security, privacy, reliability and governance
- [ ] L01 Server-side authentication for every privileged action.
- [ ] L02 Server-side role/ownership checks; never trust browser role claims.
- [ ] L03 CSRF, XSS, SSRF, injection, and path traversal protections.
- [ ] L04 Prompt-injection defense and untrusted-content boundaries.
- [ ] L05 Secret scanning and credential rotation plan.
- [ ] L06 Rate limits by user, device, tool, and provider.
- [ ] L07 Quota and cost enforcement server-side.
- [ ] L08 PII/token redaction in logs.
- [ ] L09 Encrypted transport and protected credential storage.
- [ ] L10 Data retention and deletion workflows.
- [ ] L11 User-visible consent and privacy settings.
- [ ] L12 Admin/founder controls remain role-scoped.
- [ ] L13 Moderator privileges remain least-privilege.
- [ ] L14 Audit events record action outcome without secret payloads.
- [ ] L15 Kill switch for all agent tool execution.
- [ ] L16 Provider outage and timeout handling.
- [ ] L17 Dependency/license inventory and notices.
- [ ] L18 Accessibility and localization checks.
- [ ] L19 Unit, integration, regression, and security tests.
- [ ] L20 Preview deployment validation before production.
- [ ] L21 Back4App Cloud Code deployment verified separately from frontend.
- [ ] L22 No false claims of guaranteed security, autonomy, or availability.

## M. Existing AETHRION compatibility and regression gates
- [ ] M01 Preserve 28-model catalogue and existing provider fallback.
- [ ] M02 Preserve normal/deep/agent/developer chat modes.
- [ ] M03 Preserve vizyonAlChat and all legacy function names.
- [ ] M04 Preserve vizyonAlScreenRead and vizyonAlLiveScreenStream.
- [ ] M05 Preserve vizyonAlFileAnalyze and vizyonAlFileCreate.
- [ ] M06 Preserve Coach chat/history/share.
- [ ] M07 Preserve AETHRION API key creation, reveal, usage, and revocation.
- [ ] M08 Preserve login, registration, social auth, verification, and recovery.
- [ ] M09 Preserve quotas, plans, and role restrictions.
- [ ] M10 Preserve Teams, Academy, 3D Studio, video studio/editor, marketplace, and community.
- [ ] M11 Preserve all existing legal/policy routes.
- [ ] M12 Preserve localStorage compatibility keys and existing DOM IDs.
- [ ] M13 Preserve Vercel static-root deployment layout.
- [ ] M14 Preserve Back4App Cloud Code as a separately deployed artifact.
- [ ] M15 No changes to Tdev2027 or SENTRIX.

## Current repository facts observed before implementation
- Production baseline branch: `main`; baseline commit: `47cc19b46a7e0817a4295c0c3c3c5ec781355369`.
- Implementation branch: `feat/aethrion-jarvis-integration`; this work is isolated from production until a reviewed merge and separate Back4App deployment.
- The repository already contains a large Back4App Cloud Code file with 286 registered Cloud functions, including model routing, web search, file analysis, screen analysis, voice chat, agent/developer wrappers, reminders, and assistant settings. Their existence does not prove every provider is configured or every path works in production.
- The current `aethrion-jarvis.js` is a browser widget. It uses browser speech recognition/synthesis, local browser timers/reminders, `vizyonAlChat`, and `vizyonAlFileAnalyze`. It does not itself implement a full desktop companion, cross-platform OS automation, a real wake-word service, or a complete multi-agent tool executor.
- The current `aethrion-jarvis.html` explicitly says desktop control and autonomous external actions are not enabled in that page.
- Existing screen-analysis Cloud Code endpoints exist, but the frontend and permission lifecycle need end-to-end verification.
- The homepage includes a separate legacy full-screen JARVIS UI. Its behavior must be reconciled with the newer widget without deleting legacy IDs or handlers.
- The current GitHub Actions workflows provide syntax/static checks; they do not prove live provider, auth, desktop, or social integrations.

## Implementation changes on the feature branch (not yet production deployed)
- Agent mode routes through the authenticated `vizyonAlAgent` Cloud Code endpoint; the server prompt was tightened so it does not claim nonexistent tools or unrestricted permissions.
- Voice-recognized messages use `vizyonAlVoiceChat`; the frontend avoids duplicate user-message bubbles. The panel also contains an OpenAI Realtime WebRTC path using a short-lived server-minted client secret, DataChannel captions/events and interruption controls; provider/device behavior remains a live-test gate.
- Orb state colors now distinguish listening (green), thinking (yellow), speaking (blue), and error (red); a stop-speech control was added.
- User-clicked, browser-native one-frame screen and camera analysis are present. Live screen and live camera sessions also capture a frame every five seconds, require explicit browser permission, keep camera audio disabled, expose a stop control and stop on page hide or after ten minutes. Single-camera capture prefers (but does not require) a rear camera.
- Cloud Code voice, Realtime client-secret creation, single-frame screen, live-screen/camera and reminder routes use strict fail-closed rate limits. Existing unrelated routes still require a wider rate-limit audit.
- Screen and document inputs now carry explicit untrusted-content boundaries. FileCreate HTML output escapes user-supplied title/content to address an XSS injection risk.
- Reminder creation now validates calendar dates/time strings, caps titles, and applies a strict per-account request limit.
- Existing file-analysis behavior, compatibility names, and the 28-model catalogue were not intentionally removed.
- The source now targets the current stable `gemini-3.8-flash` model for screen/camera and multimodal file analysis; the retired Gemini 2.0 Flash endpoints are guarded by regression tests. These are feature-branch changes only. They do not prove provider credentials, mobile pairing, live phone camera relay, OS-level desktop control, video rendering or upload availability.

## Current feature-branch implementation status (2026-11-08)

The historical baseline is 249 acceptance criteria; the current A–Q document contains 263 checkbox entries. See the matrix accounting note above; all entries remain tracked until reconciled. The checkboxes are intentionally not mass-checked: a source-code change or green static workflow is not proof that the end-to-end capability is working.

### Implemented in this feature branch, pending separate deployment
- [x] JARVIS agent chat mode is routed through the authenticated `vizyonAlAgent` Cloud Code endpoint. This endpoint currently remains an agent-prompt wrapper around `vizyonAlChat`; it is not an OS tool executor.
- [x] Speech-recognized messages route through `vizyonAlVoiceChat`; duplicate user message rendering was removed. Full-duplex Realtime/WebRTC source is also present, but its real account/provider/browser behavior still needs end-to-end testing.
- [x] Browser speech UI has a selectable language set (Turkish, English, German, French, Spanish, Arabic), speech output cancellation, and visible listening/thinking/speaking/error orb colors. Full-duplex Realtime/WebRTC barge-in and wake-word are not implemented.
- [x] User-started one-frame screen analysis uses the browser permission picker and stops the selected stream after one frame. One-frame camera and bounded live screen/camera frame streams are present in source; hardware/provider tests remain pending.
- [x] Opt-in JARVIS memory backend and UI controls were added: private-env-only encryption key, AES-GCM encrypted values, per-user ACL/ownership filters, explicit consent, expiry, listing and deletion, plus a bounded cleanup job.
- [x] Video 2–5 architecture/security criteria were documented; the JARVIS safety smoke workflow now statically checks memory consent/encryption/ownership/deletion rules.

### Still not implemented or not yet verified end-to-end
- [ ] Back4App must be configured with a private `JARVIS_MEMORY_ENCRYPTION_KEY` value (at least 32 characters), then `back4app/main.js` must be deployed separately. Expired-memory cleanup job must be scheduled.
- [ ] Real user-account integration tests for memory isolation, opt-out, expiry, deletion, provider prompt inclusion, and key rotation.
- [ ] QR pairing server, desktop companion installer, mobile app/QR scanner, authenticated device registry, WebRTC phone-camera relay, and `python jarvis_server.py`.
- [ ] Native Windows/macOS/Linux app and browser agents with explicit permissions, sandboxing, signed updates and real OS task execution.
- [ ] Actual FFprobe/Whisper/scene/silence analysis, editable EDL, FFmpeg render, output quality verification, YouTube OAuth, resumable upload and verified channel publication.
- [ ] Live provider/browser/device verification for full-duplex audio, interruption/barge-in, voice stability, reconnect and microphone failure paths. A legacy opt-in wake-word toggle exists but is not an always-on wake-word service; neural voice and speech-synchronized avatar are not verified.
- [ ] Official social connectors and OAuth tokens, real notifications, weather provider, system resource bridge and approved local app/media controls.
- [ ] Full static+dynamic penetration review for all legacy Cloud Functions, atomic distributed rate limiting, dependency and license audit, CORS/CSRF/SSRF tests, plus actual device and preview deployment regression tests.

## Release gate
Do not mark the project complete until every checklist item has a status and evidence. A checked box requires an automated test, a verified provider configuration, or a documented manual test. A successful GitHub commit is not evidence of a successful production deployment.


## N. Mobile QR pairing and cross-device control (Video 2)
Current implementation note (2026-12-25): AETHRION Kumanda uses authenticated HTTPS command queues and an outbound-polling desktop agent, which supports remote operation across networks without inbound port forwarding. A local `uzak-kontrol-hazirla` consent preset pre-authorizes only bounded screen/input/app scopes; shell and power actions remain separately gated. Wake-on-LAN can be relayed by a different online AETHRION agent on the target LAN, with a persistent permission bound to one target MAC. This does not provide continuous live desktop video; WebRTC/TURN and full end-to-end streaming tests remain outstanding.

- [ ] N01 Desktop companion generates a short-lived QR pairing challenge for the signed-in AETHRION account.
- [ ] N02 QR challenge contains no long-lived access token, refresh token, API key, or desktop-control secret.
- [ ] N03 Pairing challenge is cryptographically random, single-use, expires within 120 seconds, and is rate-limited.
- [ ] N04 Desktop and mobile both display a confirmation step before the device is trusted.
- [ ] N05 Pairing is bound server-side to the authenticated account, desktop installation, and mobile device.
- [ ] N06 Pairing and remote control use TLS; insecure plain-HTTP LAN control is rejected.
- [ ] N07 Mobile device receives a revocable, scoped session; revoking a device invalidates active sessions.
- [ ] N08 Desktop exposes an emergency disconnect/kill switch and a visible connected-device list.
- [ ] N09 Mobile can submit voice/text tasks to a desktop task queue with progress and final results.
- [ ] N10 Desktop shows the incoming task, proposed steps, permissions and approval state before execution.
- [ ] N11 Mobile camera sharing requires a direct user action, browser permission, visible streaming state and immediate stop control.
- [ ] N12 Desktop camera sharing likewise requires a separate permission grant and cannot start in the background.
- [ ] N13 Screen sharing uses the platform permission chooser and stops when the user ends the session.
- [ ] N14 Reconnect, expiry, lost-device revocation and concurrent-session behavior are tested.
- [ ] N15 The documented `python jarvis_server.py` entry point is provided only after the companion server, dependencies, TLS/pairing flow and platform tests are implemented.

## O. Autonomous video editing and YouTube workflow (Video 4)
- [ ] O01 User selects or explicitly grants access to the source video folder; no unrestricted disk crawl.
- [ ] O02 Media inventory records duration, codecs, dimensions, frame rate, audio tracks and file integrity.
- [ ] O03 Speech transcription produces timestamped segments through a configured Whisper-compatible provider.
- [ ] O04 Silence detection proposes edits with configurable thresholds; it does not blindly delete every pause.
- [ ] O05 Scene/shot detection and duplicate/near-duplicate analysis identify candidate cuts.
- [ ] O06 An edit decision list (EDL) records source timestamps, proposed cuts, transitions and retained segments.
- [ ] O07 User can preview, adjust and approve the EDL before rendering.
- [ ] O08 Original source files remain unchanged; outputs are written to a separate, user-selected destination.
- [ ] O09 FFmpeg render runs with bounded CPU/memory/time, safe arguments and no model-generated shell concatenation.
- [ ] O10 Captions/subtitles support language selection, timestamps and editable text.
- [ ] O11 Audio/video synchronization, codec compatibility, duration, black frames and output readability are checked after render.
- [ ] O12 Export presets cover target platform dimensions, frame rate, bitrate and audio settings.
- [ ] O13 Title, description, chapters and tags are generated as drafts and shown for review.
- [ ] O14 YouTube upload uses the official YouTube Data API with the narrow `youtube.upload` OAuth scope and server-side token storage.
- [ ] O15 Upload uses resumable transfer, progress reporting, retry handling and quota-aware behavior.
- [ ] O16 User explicitly approves channel, visibility (private/unlisted/public), metadata and final upload before the external action.
- [ ] O17 Upload completion is verified through the API; the system never reports success merely because a request was sent.
- [ ] O18 OAuth refresh/revocation, token rotation, failed uploads and partial-upload cleanup are tested.

## P. JARVIS orb states and local command surface (Video 5)
- [ ] P01 Idle/ready state has a neutral visual treatment.
- [ ] P02 Listening state is green and appears only while speech input is active.
- [ ] P03 Thinking state is yellow and appears only while a task/provider request is pending.
- [ ] P04 Speaking state is blue and returns to idle when speech ends or is stopped.
- [ ] P05 Error state is red and includes an accessible text explanation.
- [ ] P06 Acting/paused states have distinct, truthful labels and do not imply an action occurred before verification.
- [ ] P07 Orb colors are paired with text/ARIA state so color is never the only signal.
- [ ] P08 App launch/close uses a desktop-companion allowlist, explicit permission and verified process state.
- [ ] P09 Music playback and media controls use an authorized application/API integration, not account scraping.
- [ ] P10 WhatsApp/web messaging uses official supported APIs and a send-preview-confirm workflow.
- [ ] P11 Weather information comes from a configured provider and reports source/time.
- [ ] P12 CPU/RAM/battery/system metrics are read through a local companion with user consent and clear disclosure.
- [ ] P13 Terminal tasks use a sandboxed command runner and strict command/argument allowlists; arbitrary model-generated shell is blocked.
- [ ] P14 Keyboard/mouse actions are scoped to an approved app/window/session and require confirmation for consequential changes.
- [ ] P15 No wake-word, microphone, camera, screen capture or desktop monitoring runs invisibly.

## Q. Production security and release gates (Video 3)
- [ ] Q01 Authentication checks a valid Parse session/server identity on every protected operation.
- [ ] Q02 Server-side ownership and role checks cover every record, device, task and connector.
- [ ] Q03 Every function validates parameter type, size, enum, format and allowed fields before work begins.
- [ ] Q04 HTML and other output contexts are escaped with context-appropriate encoders; file export paths are covered by XSS tests.
- [ ] Q05 Query construction, NoSQL operators, path traversal, SSRF and command injection are tested and blocked.
- [ ] Q06 State-changing browser requests have CSRF protections appropriate to the Parse/session architecture.
- [ ] Q07 CORS allows only explicitly configured production/preview origins; CORS is not treated as authentication.
- [ ] Q08 High-cost endpoints enforce per-account/device/provider limits and fail closed when the limiter store is unavailable.
- [ ] Q09 Global exception handling returns generic public errors while preserving private diagnostic details server-side.
- [ ] Q10 Server responses never expose stack traces, secrets, provider tokens, environment values or raw credential-bearing URLs.
- [ ] Q11 Secret scanning runs before commits and in CI; leaked credentials have a documented rotation process.
- [ ] Q12 Dependency lockfiles, `npm audit`, Python dependency checks and license notices are maintained.
- [ ] Q13 CI performs syntax, unit, integration, security and compatibility tests; static grep is not treated as runtime proof.
- [ ] Q14 Audit events identify actor, device, action, scope, approval and outcome without storing sensitive payloads.
- [ ] Q15 Secure headers, CSP, HTTPS and cookie/session settings are reviewed for every deployed origin.
- [ ] Q16 Production frontend and Back4App Cloud Code releases are separate, versioned, backed up and rollback-tested.

## Video-specific implementation status and known limits
- The new orb states and one-shot browser screen-analysis control are implemented on the feature branch; real-browser permission and provider tests are still required.
- Strict fail-closed rate limiting is added for voice chat, one-frame screen analysis, live screen analysis and reminder creation. The legacy general-purpose limiter and other Cloud Functions still need a wider concurrency/distributed-rate-limit review.
- HTML output escaping and untrusted-document/screen prompt boundaries are implemented on the feature branch; they are defense-in-depth and do not guarantee prompt-injection immunity.
- No `jarvis_server.py`, native desktop companion, QR pairing broker, WebRTC phone-camera relay, FFmpeg execution service or YouTube OAuth/upload connector has been claimed as implemented.
- Current public JARVIS pages and backend functions require end-to-end account/provider tests before any capability is labelled live.


## Source state on 2026-11-08 after follow-up changes

The current feature branch contains the following additional source changes: migration away from retired Gemini 2.0 Flash model IDs to the stable Gemini 3.8 Flash model; preferred-not-required rear-camera constraints for laptop/mobile compatibility; stricter global-unicast IPv6 validation for configurable outbound gateways; Realtime session and camera URL-guard regression assertions; a refreshed JARVIS browser cache key and Back4App build identifier.

The Realtime browser path follows the current OpenAI WebRTC client-secret flow (server-minted short-lived credential, browser-side peer connection, SDP exchange and DataChannel event handling). References: [OpenAI Realtime WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc) and [Gemini 3.8 Flash model](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash).

**Do not mark the 249-item baseline complete.** These new checks are static regression assertions. They do not replace a real authenticated Back4App deployment, valid provider credentials, browser permission tests, multi-account memory isolation tests, microphone/camera hardware tests, or a full security review. Video creation/rendering/YouTube publishing remains outside the current assignment.

## Implementation update — 2026-11-08 (live voice and phone pairing)
Source-level and simulated-backend verified (headless browser with a fake Parse backend and fake speech recognition), **not yet verified on a real phone or live Back4App**:
- Continuous listening: "Aktif et" keeps the microphone open until "kapat"/the button; visible green indicator; recognition pauses while the assistant speaks (echo guard); queued utterances.
- Voice output: best available language voice auto-selected (or user choice), text cleaned of markdown/URLs and split into sentences so long replies are not cut off.
- Phone ↔ PC pairing (section N): QR (own encoder, decode-verified with an independent decoder) and 8-character code, same-account only, 10-minute pairing window then 2-hour session, ACL-private server records, rate limited. Phone sends text commands; replies return to the phone. No operating-system control.
- Still not implemented (needs external services or a separately installed program): desktop companion/OS control, UI-TARS, social/e-mail/calendar connectors, video/YouTube (excluded by the owner).

## Implementation update — 2026-11-08 (JARVIS Eklentileri / connectors)
New sidebar feature **JARVIS Eklentileri** (`aethrion-connectors.js`) plus `aethrionConnectorProxy` in `back4app/main.js`.
- Connectors: Google Takvim, Gmail (read + draft, never auto-send), Google Drive (metadata read), GitHub, Slack (webhook), Discord (webhook), Telegram (bot), Notion, Back4App (REST key only, master key refused), generic webhook.
- Safety: user supplies own token; read is free, write needs a per-connector write permission AND a confirmation dialog every time; server proxy only calls fixed endpoints, validates every argument, blocks private/non-https hosts (SSRF), never stores or logs tokens, rate limited, size capped.
- JARVIS chat shortcuts: `@github repos`, `@takvim`, `@gmail`, `@drive`, `@notion ara …`, `@slack mesaj …`, `@eklentiler`.
- Verified with a headless browser and a fake backend (cards, connect, read, blocked write, permitted write, @command). Google sign-in/scopes need the OAuth client to list these scopes and test users in Google Cloud Console; Gmail/Drive scopes may need Google app verification for non-test users. Not verified against real GitHub/Slack/Notion/Google accounts.
- Not implemented: UI-TARS style vision-driven computer control, a general "install any MCP server" marketplace, social networks other than those listed, video-generation connectors (video excluded).
