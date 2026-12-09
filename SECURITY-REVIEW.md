# AETHRION Security Review — Open Items

**Review type:** static source inspection and local regression tests. This is not a penetration test or confirmation that the reviewed Cloud Code is deployed.

## First-install admin initialization

The first-install path previously allowed initialization whenever the user table was empty. That bypass is removed: `initAdminUsers` now requires a server-master request or an authenticated founder, and browser code no longer invokes it. Login endpoints only trigger initialization for a missing configured account when the submitted password matches the corresponding server-side configured password.

`tests/admin-bootstrap.test.js` covers anonymous and non-founder denial, configured-credential gating, and repeat initialization behavior. Before production rollout, confirm the deployed Cloud Code matches this source and exercise the initialization flow against staging.

## API key management

`getUserApiKeyValue` requires an authenticated user and checks that the key record's `user_email` matches that user's email before decrypting or returning its value. This is a source-level ownership check; verify cross-account denial, logging, revocation and rotation behavior against the deployed Cloud Code. A stable user ID/pointer would be preferable to mutable email as the ownership key.

## Evidence and limitations

- `back4app/main.js` contains the Cloud Code functions reviewed above; browser-provided options are not treated as authorization.
- This review does not establish that the current production deployment uses the repository's Cloud Code or configuration.
- Review Parse class-level permissions, API-key storage, and Vercel/Back4App secret settings before claiming the eight layers are fully implemented.

## Resolution checklist
- [x] Add source-level authorization and configured-credential regression coverage for `initAdminUsers`.
- [x] Confirm `getUserApiKeyValue` checks authenticated ownership in source.
- [ ] Confirm deployed Cloud Code matches the reviewed source and initialization is safe in staging.
- [ ] Test cross-account API-key denial, revocation and rotation against staging.
- [ ] Confirm all privileged operations reject unauthorized users server-side.
- [ ] Confirm no master key/provider secrets exist in the browser bundle or Git history.
- [ ] Record deployment and staging evidence before closing this item.
