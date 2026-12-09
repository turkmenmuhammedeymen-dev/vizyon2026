# AETHRION — Public Documents & Legal Release Checklist

**Purpose:** editorial and engineering control list for public-facing policies and agreements. This document is not legal advice and does not certify compliance.

## Release rule

Do not describe a policy as final, legally approved, or compliant until the actual operator, product behavior, data flows, retention rules, payment flows (if any), and applicable legal requirements have been checked. Do not replace unknown facts with plausible-sounding guesses. Keep unresolved items visibly marked as pending.

## Required owner and operator facts

- [ ] Confirm the legal person or entity that operates the service.
- [ ] Confirm the public business/contact address and formal notice address, if applicable.
- [ ] Confirm the correct privacy/data-protection contact channel.
- [ ] Confirm who controls each service and whether any processors or joint controllers are involved.
- [ ] Confirm the age eligibility rules and the process for users who are minors. Do not publish an age threshold that has not been decided and implemented.
- [ ] Confirm the effective date, last-reviewed date, document version, and responsible reviewer for every agreement.

## Technical evidence required before publication

- [ ] Map account creation, sign-in, Google/Facebook identity flows, verification, password recovery, session management, and deletion.
- [ ] Inventory every data category actually collected: account/profile, prompts, files, generated content, diagnostics, security events, support messages, device/session metadata, and payment data if enabled.
- [ ] For each category, record purpose, collection source, legal basis, recipients, access roles, retention rule, deletion behavior, backup behavior, and cross-border transfer status.
- [ ] Confirm the actual Parse/Back4App classes and fields used by the deployed application; do not infer from frontend labels.
- [ ] Confirm each AI/model provider and the exact data sent to it by feature. Distinguish local/self-hosted inference from third-party cloud inference.
- [ ] Confirm hosting, CDN, analytics, anti-abuse/IP reputation, email, OAuth, media, and storage providers from deployed configuration.
- [ ] Inspect cookies, localStorage, sessionStorage, service workers, analytics tags, and third-party SDK storage in a clean browser session.
- [ ] Confirm account export, correction, deletion, objection, and support workflows end-to-end.
- [ ] Confirm security incident handling and vulnerability disclosure contact routes.
- [ ] Confirm payment provider, merchant identity, plan terms, renewal/cancellation, invoices, and refund workflows before describing any paid plan.
- [ ] Confirm API key creation, display, revocation, storage, scopes, rate limits, and logging behavior.

## Document-by-document register

| Document | Required evidence / review |
|---|---|
| User Agreement | Operator identity, service scope, eligibility, account rules, IP, suspension, liability language, dispute/contact process |
| Privacy Policy | Actual data inventory, purposes, bases, recipients, transfers, retention, rights and request workflow |
| KVKK Notice | Data controller identity, Article 10 information, categories, purposes, legal bases, recipients, transfer safeguards and application method |
| Cookie Policy | Browser-observed cookies/storage, purposes, durations, consent/choice controls where required |
| Data Retention & Deletion | Per-category retention, backups, processor deletion and verified deletion workflow |
| Third-party Services | Current provider inventory, features, data sent, regions and provider policy links |
| AI Use Policy | Model/provider routing, limitations, human review, prompt/file handling and safety reporting |
| Acceptable Use | Enforceable rules, abuse response, appeals and reporting channels |
| API Terms | Authentication, key lifecycle, rate limits, permitted use, security and termination |
| Refund & Cancellation | Real payment provider, merchant, subscription behavior and mandatory consumer rights |
| Security Policy | Controls actually deployed, limitations, incident response and disclosure process |
| Account & Session Security | Verified MFA, password reset, session listing/revocation and recovery paths |
| Intellectual Property | Ownership evidence, third-party licenses, user-content license scope and AI provider terms |
| Accessibility | Tested conformance scope, known limitations and accessible feedback channel |
| Contact & Requests | Monitored contact channels, identity verification, response workflow and escalation |

## Cross-document consistency

- [ ] Use the same AETHRION product name, canonical domain, support address, and operator description across all documents.
- [ ] Make all policy links resolve to existing public files; avoid outdated product labels and duplicate/ambiguous API names.
- [ ] Link the registration/sign-in consent text to the current agreement and privacy notice.
- [ ] Ensure the policy center lists every active public policy and does not imply that a draft is final.
- [ ] Ensure the footer and navigation work on mobile, keyboard-only navigation, and screen readers.
- [ ] Ensure no secret, API token, private repository detail, or personal data appears in public docs or client bundles.

## Verification record

Record the commit SHA, reviewer, date, browser/device coverage, route/link test result, and any unresolved items before calling a release complete.
