# AETHRION JARVIS — Full Capability Matrix and Delivery Contract

Status: implementation baseline and acceptance matrix. This document is not a claim that every item is already live.

## Non-negotiable delivery rules
- Preserve existing AETHRION AI, all 28-model routing, login/register, account roles, quotas, A27 API, Coach, Academy, 3D Studio, video tools, teams, legal pages, and legacy global function names.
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
- [ ] M07 Preserve A27 API key creation, reveal, usage, and revocation.
- [ ] M08 Preserve login, registration, social auth, verification, and recovery.
- [ ] M09 Preserve quotas, plans, and role restrictions.
- [ ] M10 Preserve Teams, Academy, 3D Studio, video studio/editor, marketplace, and community.
- [ ] M11 Preserve all existing legal/policy routes.
- [ ] M12 Preserve localStorage compatibility keys and existing DOM IDs.
- [ ] M13 Preserve Vercel static-root deployment layout.
- [ ] M14 Preserve Back4App Cloud Code as a separately deployed artifact.
- [ ] M15 No changes to Tdev2027 or SENTRIX.

## Current repository facts observed before implementation
- The current branch is `main`; baseline commit: `47cc19b46a7e0817a4295c0c3c3c5ec781355369`.
- The repository already contains a large Back4App Cloud Code file with 286 registered Cloud functions, including model routing, web search, file analysis, screen analysis, voice chat, agent/developer wrappers, reminders, and assistant settings. Their existence does not prove every provider is configured or every path works in production.
- The current `aethrion-jarvis.js` is a browser widget. It uses browser speech recognition/synthesis, local browser timers/reminders, `vizyonAlChat`, and `vizyonAlFileAnalyze`. It does not itself implement a full desktop companion, cross-platform OS automation, a real wake-word service, or a complete multi-agent tool executor.
- The current `aethrion-jarvis.html` explicitly says desktop control and autonomous external actions are not enabled in that page.
- Existing screen-analysis Cloud Code endpoints exist, but the frontend and permission lifecycle need end-to-end verification.
- The homepage includes a separate legacy full-screen JARVIS UI. Its behavior must be reconciled with the newer widget without deleting legacy IDs or handlers.
- The current GitHub Actions workflows provide syntax/static checks; they do not prove live provider, auth, desktop, or social integrations.

## Initial implementation changes on the feature branch
- JARVIS agent mode now routes to the existing authenticated `vizyonAlAgent` Cloud Code endpoint instead of calling the generic chat endpoint with an agent mode flag.
- Voice-recognized messages now route through `vizyonAlVoiceChat`.
- Duplicate user-message bubbles in the JARVIS widget were removed.
- Existing file-analysis behavior and public API names were preserved.

## Release gate
Do not mark the project complete until every checklist item has a status and evidence. A checked box requires an automated test, a verified provider configuration, or a documented manual test. A successful GitHub commit is not evidence of a successful production deployment.
