# AETHRION third-party dependency inventory (2026-11-08)

| Script / style | Version | Source | Use |
|---|---|---|---|
| Parse JS SDK | 6.0.0 (index) / 5.0.0 (legacy pages) | jsDelivr / cdnjs | Back4App client |
| three.js | r128 (0.128.0) | cdnjs / jsDelivr | 3D Studio |
| OrbitControls, GLTFLoader, GLTFExporter | 0.128.0 | jsDelivr | 3D Studio |
| Font Awesome | 6.5.1 | cdnjs | icons |
| Google Identity Services | rolling | accounts.google.com | Google sign-in |
| SENTRIX tracker | commit 633a82c7 (pinned) | jsDelivr gh | first-party analytics |

Open items: add Subresource Integrity hashes (needs network to compute), move legacy pages from Parse 5.0.0 to 6.0.0, and add a lockfile if a build step is introduced. Licenses: MIT for Parse, three.js and Font Awesome code; verify Font Awesome font license (OFL) before redistribution.

## Update 2026-11-08
- Legacy pages moved from Parse 5.0.0 (cdnjs) to Parse 6.0.0 (jsDelivr), matching index.html.
- SRI hashes were NOT added: the build sandbox cannot reach the CDNs or npm registry, and a wrong hash would block the script and break the site. Compute with `openssl dgst -sha384 -binary file | openssl base64 -A` on a networked machine, then add `integrity` and `crossorigin="anonymous"`.
