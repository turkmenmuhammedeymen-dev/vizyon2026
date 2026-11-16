# AETHRION — Comprehensive Product Audit and Safe Delivery Plan

**Audit start:** 2026-11-16
**Repository:** EMSYLLIS/vizyon2026
**Base:** main
**Work branch:** audit/aethrion-complete-product-hardening-2026-11-16
**Scope:** AETHRION only. Vizyon2027, TdevKuantum and SENTRIX are out of scope.

## Delivery promise and limits

This plan preserves all existing features and public compatibility contracts. It does not claim that the platform is flawless or fully working merely because source files exist or static checks pass. No source-only audit can certify live provider keys, Back4App authorization, Vercel deployment, browser behavior, or third-party service availability.

Production main, Vercel production, and Back4App Cloud Code are not changed by this audit branch. No secrets or environment values are copied into repository files.

## Repository facts confirmed before changes

- The connected repository is EMSYLLIS/vizyon2026, private, with main as its default branch and write permission available.
- The root is the Vercel static-site root; there is no public/ directory.
- The current homepage and application bundles are large and must not be replaced from stale copies.
- The repository already contains layered stylesheets, a feature/workspace router, Back4App Cloud Code, release-gate scripts, and GitHub Actions validation.
- docs/RELEASE-AND-REGRESSION-CHECKLIST.md explicitly requires real browser, role, provider, and deployment checks beyond static validation.
- docs/AETHRION-REPO-AUDIT-AND-WORKFORCE.md contains earlier findings and older verification snapshots. Treat its dated results as historical, not proof of current runtime status.
- scripts/check-release-gates.js already asserts a set of important legacy contracts, routing, quota, security and deployment assumptions. The new read-only audit script complements rather than replaces it.

## Non-negotiable preservation rules

1. Do not delete, rename, or wholesale replace existing feature modules, panels, stylesheets, or Cloud Code functions.
2. Keep compatibility functions and IDs, including vizyonAlChat, vizyonAlScreenRead, vizyonAlLiveScreenStream, vizyonAlFileAnalyze, kocChat, getKocHistory, shareKocConversation, createV27ApiKey, createVideoClip, generate3DWithHF, sendFounderMessage, and smartTranslate.
3. Preserve the established role policy and enforce authorization server-side. Hiding a button is not authorization.
4. Keep API keys, tokens, private URLs and signing secrets out of browser code, logs, docs, and commits.
5. Do not copy old monolithic archive code into the active app without tracing its current route, auth, quota, and data contracts.
6. Make changes in this isolated branch, validate them, and review the diff before any production merge.
7. Website deployment and Back4App Cloud Code deployment are separate release operations.

## Audit dimensions

| Area | Evidence required | Completion condition |
|---|---|---|
| Feature inventory | Current menu, registry, routes, panel IDs, pages, Cloud Functions | Every visible item mapped to its implementation and dependency |
| Feature behavior | Browser tests for success, empty, denied, timeout, and provider failure | Each feature has repeatable evidence |
| Navigation | Every button, link, overlay, modal, history selector and fallback | Correct destination; no dead or misleading controls |
| Authentication | Guest/user/moderator/admin/founder sessions | Positive and negative authorization tests pass |
| AI/model routing | Every advertised model and mode, server-side provider map | Actual provider/source is disclosed; unavailable providers fail clearly |
| Account and data | Session persistence, history, ACL, ownership, quota, rate limits | Cross-account isolation and persistence tests pass |
| Creative tools | 3D, image, video, file and export workflows | Real output path tested; unsupported paths are not presented as live |
| Responsive UI | Desktop, tablet and mobile viewports | No clipping, inaccessible controls, broken overlays or horizontal overflow |
| Accessibility | Keyboard, focus, labels, contrast, reduced motion | Core tasks usable without pointer and motion preference respected |
| Performance | Startup, asset loading, long tasks, network failures | Measured baseline and no critical regression |
| Security/privacy | CSP, XSS, SSRF, CORS, secret scan, logs, data retention | Source checks plus live configuration and authorization verification |
| Deployment | Vercel preview SHA, Back4App build ID, runtime logs | Both services match the reviewed change set |

## Feature status vocabulary

Use exactly one status for each feature:
- **Verified working:** successful end-to-end test evidence exists for the current deployed build.
- **Source present / runtime unverified:** implementation exists, but no current end-to-end evidence.
- **Partially working:** some paths work; at least one expected path is missing or fails.
- **Provider/configuration required:** implementation exists but requires a provider, credential, plan, or external service.
- **Broken:** reproducible defect with steps and evidence.
- **Intentionally restricted:** role, safety, quota, or product policy prevents access.
- **Archived/superseded:** no longer an active route; replacement must be documented.

Do not use a green status based only on a menu entry, function name, successful syntax check, or a previous deployment.

## Safe automated baseline

A new read-only script is added at scripts/aethrion-audit.js.

Run:
- node scripts/aethrion-audit.js — inventory and report.
- node scripts/aethrion-audit.js --json — machine-readable report.
- node scripts/aethrion-audit.js --strict — fail on syntax errors, missing local asset references, duplicate HTML IDs, or missing legacy compatibility names.

The script:
- scans active source trees and excludes yedek/ archives and generated dependency/build directories;
- checks every discovered JavaScript file with Node's syntax parser;
- detects likely broken local asset references and duplicate HTML IDs;
- verifies the historical public function-name contracts remain represented;
- never edits files, installs packages, contacts APIs, or prints credential values.

A report-only run is a diagnostic, not a production release gate. Dynamic URLs, generated assets and legacy duplicate IDs need human review before strict mode is adopted in CI.

## Execution order

### Gate 0 — preserve and map
- Confirm branch ancestry and preserve the exact main base.
- Inventory root pages, active scripts, styles, Cloud Code modules, tests, workflows and external dependencies.
- Map all current menu items to routes, panels, functions, roles and service dependencies.
- Compare active modules to archived features only as discovery evidence; do not bulk-restore.

### Gate 1 — source and static integrity
- Run the existing release-gate script and all repository workflows.
- Run the new read-only audit.
- Validate all JavaScript syntax and local asset references.
- Inspect duplicate IDs, event-handler overrides, duplicate script loading, missing CSS and stale cache versions.
- Review HTML/CSS/JS changes as a single integrated UI contract.

### Gate 2 — functional regression
- Test login, registration, verification, logout, session expiry and recovery.
- Test the canonical AI panel, model selector, four modes, history, file analysis, translation and quota behavior.
- Test JARVIS speech permissions, stop/close cleanup and explicitly approval-gated actions.
- Test Coach, Team, Workforce, Operations, support, moderator, founder, API-key, video, 3D and account/security panels.
- Verify all preserved legacy entry points and exact role boundaries.

### Gate 3 — visual and responsive quality
- Capture consistent screenshots at desktop, tablet and mobile sizes.
- Fix visual defects in additive CSS layers rather than replacing large existing stylesheets.
- Check navigation hierarchy, empty/loading/error states, focus indicators, contrast, reduced motion, text wrapping and touch targets.
- Do not claim a visual redesign is complete without real rendered-browser review.

### Gate 4 — backend and live integrations
- Test Back4App Cloud Code against the configured application using separate test accounts for each role.
- Verify session forwarding, ACLs, rate limits, quota atomicity, provider routing, error redaction and audit records.
- Verify each required private environment variable exists without exposing its value.
- Verify mail, AI, model gateway, file, image, 3D, video and other integrations only when their provider configuration is present.

### Gate 5 — release
- Run all tests on this branch and inspect the complete diff.
- Create a Vercel preview for the exact reviewed commit.
- Perform manual browser/device tests against the preview.
- Deploy Back4App separately only if Cloud Code changed and after explicit release approval.
- Merge to main only after critical checks pass; do not force-push.

## Current release blockers / proof still needed

- Static repository access cannot verify current Vercel deployment health or live Back4App configuration.
- No authenticated browser session or device matrix is available in this source audit.
- Provider/API availability and credentials cannot be inferred from frontend selectors.
- Earlier audit documents explicitly identify live role, support/history, Workforce, microphone/camera/screen, provider, and deployment checks that require a real runtime.
- A green CI result proves only the checks that workflow actually runs.

## Definition of done

AETHRION is ready for release only when:
1. Every currently advertised feature has a status and a mapped implementation/dependency.
2. No existing supported feature was removed or silently rerouted.
3. All critical routes and role boundaries pass end-to-end tests.
4. No critical JavaScript syntax, broken local asset, or console/runtime error remains.
5. Desktop and mobile UI have been visually inspected.
6. Provider limitations are disclosed accurately.
7. Vercel preview and Back4App build correspond to the reviewed source.
8. The full diff and rollback path are reviewed.

**Important:** “Hatasız, eksiksiz, kusursuz” cannot be guaranteed in advance. The release target is measurable evidence, zero known critical defects, and a reversible deployment—not an unsupported promise.


## Existing pull-request queue — integration risk

A repository search for open pull requests found a substantial pending change queue, including PRs #84–#113. The visible titles cover the all-features home catalog, corporate/light theme layers, additional user/admin features, AI panel layout changes, desktop-agent capabilities, parent controls, reminders, download fixes, and other recent changes.

These PRs are not automatically part of the current main branch. Their source, tests, base ancestry, conflicts, permissions, and dependencies must be reviewed individually before integration. Do not bulk-merge the queue or copy files from those branches into main: overlapping changes can undo newer fixes or introduce duplicate handlers and stale assets.

PR #114 (this audit foundation) is a draft based directly on the current main commit. It is intentionally separate from the product-feature PR queue.


## Open pull request review — 2026-11-16

The repository's open PR search currently returns PRs #1, #17, #34, #48, #114 and #115. The GitHub connector provides their descriptions and the current-main comparison, but not the complete PR file diffs in this workflow; therefore this is a scope/overlap review, not a claim that every changed line in each PR has been reviewed.

| PR | Declared scope | Current-main overlap / decision |
|---|---|---|
| #1 | Site-wide refresh: security/legal/API/SEO/voice | High overlap with legal pages, API docs, identity metadata and voice; review exact diff before selective integration. |
| #17 | IPQS IP-classification diagnostics in Cloud Code | Back4App Cloud Code overlap; security-sensitive and must be independently reviewed and staged before combining. |
| #34 | index.html structure and user-agreement metadata | Direct overlap with homepage and legal metadata changed in this branch; compare exact HTML structure before combining. |
| #48 | Secure Kaggle Gateway and 29-model routing | Critical AI routing and Back4App overlap. PR description itself says all 29 routes are not production-verified; do not merge until credentials/provider tests pass. |
| #114 | Read-only audit baseline | Included as the audit foundation in this branch; keep its audit script/workflow and documentation. |
| #115 | AETHRION identity/API compatibility migration | This branch; draft pending full review and live integration checks. |

No open PR was bulk-merged. In particular, #17 and #48 modify or depend on the same Cloud Code surface touched by the identity/API migration; their exact file diffs and staging behavior must be checked before any merge.

## Current branch automation evidence

For head commit `42fb1c682f38978d5eec2dc5d62e345e1ebe3128`, GitHub Actions reported success for:
- browser and Back4App JavaScript syntax;
- syntax/auth wiring;
- full repository source validation;
- security/legal syntax validation;
- project unit/browser test workflow;
- read-only repository audit;
- JARVIS safety smoke.

These checks are evidence only for the checks implemented by those workflows. They do not verify a real Back4App deployment, credentials, provider availability, account-role isolation, or visual rendering on physical mobile devices.

## Legacy feature labels needing product-owner decision

The current active pages still contain legacy labels for **Vizyon Devriye**, **Vizyon Destek**, and internal `vizyonAl*` panel/function identifiers. Their references are used as moderation/support/AI panel concepts, not proven to be an isolated unused Vizyon2027 product. Renaming these to AETHRION Guard, AETHRION Support and AETHRION AI is safer than deleting them without dependency tracing. If the owner explicitly wants those capabilities removed rather than renamed, that requires a separate removal plan and confirmation because it changes product functionality.
