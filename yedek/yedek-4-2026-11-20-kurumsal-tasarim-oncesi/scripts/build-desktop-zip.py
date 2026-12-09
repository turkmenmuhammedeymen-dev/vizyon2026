#!/usr/bin/env python3
"""desktop-agent/ klasöründen downloads/aethrion-desktop-agent.zip üretir (deterministik)."""
import os, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, out = os.path.join(root, "desktop-agent"), os.path.join(root, "downloads", "aethrion-desktop-agent.zip")
os.makedirs(os.path.dirname(out), exist_ok=True)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for name in sorted(os.listdir(src)):
        p = os.path.join(src, name)
        if not os.path.isfile(p): continue
        i = zipfile.ZipInfo("AETHRION-Masaustu-Ajani/" + name, (2026, 11, 8, 0, 0, 0))
        i.external_attr = (0o755 if name.endswith((".sh", ".py")) else 0o644) << 16
        z.writestr(i, open(p, "rb").read(), zipfile.ZIP_DEFLATED)
print("ok", out)
