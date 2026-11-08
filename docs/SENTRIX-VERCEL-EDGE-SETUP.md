# SENTRIX Edge adapter — AETHRION Vercel project

This project is a framework-agnostic static HTML site. The root `middleware.js` uses Vercel Routing Middleware (Node.js runtime), not Next.js middleware or a browser-side script.

## What is implemented

- Intercepts requests for the explicitly configured host (defaults to `vizyon2026.vercel.app`).
- Calls the SENTRIX public access-status Cloud Function with a fresh HMAC-SHA256 proof.
- Records a valid edge heartbeat through `sentrixGetPublicAccessStatus`.
- Serves a no-cache health response at `/__sentrix/health`.
- Enforces a blocked state with a SENTRIX maintenance page.
- Validates one-time access codes server-side and issues a five-minute HttpOnly/Secure/SameSite cookie.
- Passes traffic through unchanged while configuration is incomplete, so adding the adapter does not accidentally take AETHRION offline.
- Once all settings exist, fails closed if the signed Back4App check fails; it never reports an unverified site as protected.

## Required configuration

Set these in the Vercel project **Settings → Environment Variables**, Production first. Do not put any of these values in frontend files, HTML, localStorage, or public source control.

| Variable | Value |
|---|---|
| `SENTRIX_SITE_ID` | The `siteId` belonging to the verified SENTRIX property for `vizyon2026.vercel.app`. Retrieve it from the authenticated SENTRIX account's `sentrixListDomains` result. |
| `SENTRIX_APP_ID` | SENTRIX Back4App Application ID. |
| `SENTRIX_JS_KEY` | SENTRIX Back4App JavaScript key. |
| `SENTRIX_EDGE_SHARED_SECRET` | At least 32 characters; must exactly match the Back4App Parse Config value named `SENTRIX_EDGE_SHARED_SECRET`. |
| `SENTRIX_BYPASS_SECRET` | A separate random secret of at least 32 characters, used only to sign five-minute access cookies. |
| `SENTRIX_ENFORCED_HOST` | Optional. Defaults to `vizyon2026.vercel.app`. For multiple hostnames, use a comma-separated allowlist only after each hostname has its own verified SENTRIX property and matching `siteId` mapping. |

The adapter currently supports one `SENTRIX_SITE_ID` per Vercel project configuration. Do not add multiple hostnames to `SENTRIX_ENFORCED_HOST` until the adapter is extended with a per-host siteId map.

## Deployment and verification

1. Deploy the reviewed `main` branch to the `vizyon2026` Vercel project.
2. Configure the environment variables above in Vercel and redeploy after changing them.
3. Ensure the same `SENTRIX_EDGE_SHARED_SECRET` exists in Back4App Parse Config.
4. Open `https://vizyon2026.vercel.app/__sentrix/health`.
5. A successful response must contain `ok: true`, `stage: "edge_to_back4app_verified"`, and `edgeProof: "verified"`.
6. In SENTRIX, refresh the selected property. Its enforcement state should show `connected: true`, provider `vercel-routing-middleware`, and a recent `lastSeenAt`.
7. Only then run a controlled maintenance-gate test on the property you own, including manual reopen and five-minute bypass-cookie expiry.

A `503` health response with `stage: "configuration"` lists missing environment-variable names only. A `503` with `stage: "back4app_handshake"` reports a non-secret failure reason. A `404` means the deployment is not invoking the middleware for that request.

## Operational notes

- GitHub commits do not deploy Back4App Cloud Code. The existing SENTRIX Cloud Code must already include `sentrixGetPublicAccessStatus` and `sentrixValidateAccessCode`.
- This is an authorized maintenance gate for the configured hostname, not a universal remote shutdown mechanism. Other providers and domains need their own owner-authorized traffic integration.
- Health requests and normal page requests refresh the signed heartbeat. The SENTRIX panel considers heartbeats fresh for 120 seconds.
- Static assets are also subject to the middleware matcher (all paths), so keep an eye on request volume and Back4App usage.
