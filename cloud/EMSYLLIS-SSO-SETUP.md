# AETHRION — EMSYLLIS ID integration gate

AETHRION currently uses its own Parse application and existing Parse sessions. Keep those accounts and all AETHRION data in place.

## Required before SSO can be enabled

1. Confirm Back4App supports a custom OIDC authentication adapter for the exact Parse Server version used by this app.
2. Register AETHRION as OIDC client `aethrion` with EMSYLLIS ID.
3. Add the adapter at the Parse Server authentication layer, not as a browser-only Cloud Code shortcut.
4. Map the verified immutable EMSYLLIS subject to an AETHRION `_User` only after fresh proof of control of both accounts.
5. Let the AETHRION Parse Server issue its own local session.
6. Preserve existing username/password login as recovery until migration and rollback tests pass.

## Security rules

- Never send Parse Master Key, local session token, password, or private OIDC client secret to EMSYLLIS frontend.
- Never link accounts by email equality alone.
- Never create a Parse session by manually inserting a `_Session` row or by changing an existing user's password.
- Do not remove current login, registration, or recovery flows.
- Keep SSO disabled until Back4App confirms adapter support and the complete flow passes tests.

The current `emsyllis:auth-state` event is only a UI status signal; it is not proof of EMSYLLIS identity.


## Implemented Cloud Code (2026-11-10)

`back4app/main.js` now loads `back4app/emsyllis-identity.js`. The destination functions are `emsyllisLinkLocalAccount`, `emsyllisGetLinkedIdentity`, and `emsyllisUnlinkLocalAccount`. They require an already-authenticated AETHRION user, verify a short-lived RS256 assertion whose audience is `aethrion`, and store only the immutable EMSYLLIS subject. Account linking never uses email matching and never changes passwords or Parse sessions.

Set `EMSYLLIS_ID_PUBLIC_KEY` in AETHRION Back4App Cloud Code server environment. The matching private key stays only in EMSYLLIS Back4App server environment as `EMSYLLIS_ID_PRIVATE_KEY`. Never put either private key or Master Key in the repository or browser.

This is account linking, not seamless SSO. A supported Parse authentication adapter is still required to let EMSYLLIS sign a user into AETHRION without a separate local login. Existing AETHRION login, registration, recovery and data remain unchanged.
