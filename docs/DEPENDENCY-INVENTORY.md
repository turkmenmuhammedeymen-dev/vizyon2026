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
