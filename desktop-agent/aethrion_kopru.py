#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AETHRION Uyandırma Köprüsü — evde 7/24 açık duran küçük bir cihazda çalışır.

Neden var? Kapalı bir bilgisayar internetten gelen hiçbir şeyi duyamaz. Dünyanın öbür ucundan «PC'yi aç»
dediğinde komutu alıp EVİN İÇİNDE Wake-on-LAN sinyali gönderecek, sürekli açık bir cihaz gerekir. Köprü bu cihazdır:
Raspberry Pi, NAS, eski bir bilgisayar/mini PC, Termux'lu eski Android telefon veya OpenWrt router (Python 3 olan her şey).

Güvenlik
  * Yalnızca HESABINLA eşleşir (kod/QR); dışarıdan gelen bağlantı kabul etmez, router'da port açmaya gerek yoktur.
  * Yalnızca şu komutları işler: ping, bilgi, uyandir, pc-ac, priz. Kabuk komutu, ekran, tıklama, yapay zekâ görevi YOKTUR.
  * Uyandırılabilecek MAC adresleri yalnızca burada, yerel olarak (--izin) tanımlanır; uzaktan eklenemez.
  * Akıllı priz adresi yalnızca ev ağındaki (özel IP) adreslere izin verir.
Kurulum: python3 aethrion_kopru.py  →  kodu/QR'ı sitede onayla  →  python3 aethrion_kopru.py --izin AA:BB:CC:DD:EE:FF
"""
import ipaddress, json, os, platform, re, sys, threading, time, urllib.parse, urllib.request

import aethrion_agent as A

A.CONFIG_FILE = os.path.join(A.HOME, "kopru.json")
A.LABEL_PREFIX = "Köprü"
MAX_WAKES_PER_MIN = 6
_WAKES = []
PRIZ_KEYS = ("ac", "kapat", "durum")


def cfg_get():
    try:
        with open(A.CONFIG_FILE, "r", encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def cfg_set(d):
    A.save_config(d)


def allowed_macs():
    out = []
    for m in cfg_get().get("izinli_mac", []):
        n = A.norm_mac(m)
        if n and n not in out:
            out.append(n)
    return out


def add_mac(text):
    mac = A.norm_mac(text)
    if not mac:
        raise ValueError("Geçersiz MAC adresi. Örnek: AA:BB:CC:DD:EE:FF")
    c = cfg_get()
    lst = allowed_macs()
    if mac not in lst:
        lst.append(mac)
    c["izinli_mac"] = lst
    cfg_set(c)
    return mac


def remove_mac(text):
    mac = A.norm_mac(text)
    c = cfg_get()
    c["izinli_mac"] = [m for m in allowed_macs() if m != mac]
    cfg_set(c)
    return mac


def private_url(url):
    """Yalnızca ev ağındaki (özel/loopback IPv4) http adreslerine izin verir; dışarıya istek atılmaz."""
    u = urllib.parse.urlparse(str(url or "").strip())
    if u.scheme != "http" or not u.hostname:
        return False
    try:
        ip = ipaddress.ip_address(u.hostname)
    except ValueError:
        return False
    return ip.version == 4 and (ip.is_private or ip.is_loopback) and not ip.is_link_local and not ip.is_multicast


def set_priz(ac, kapat, durum=""):
    for v in (ac, kapat):
        if not private_url(v):
            raise ValueError("Priz adresleri ev ağındaki http://192.168.x.x biçiminde olmalı.")
    if durum and not private_url(durum):
        raise ValueError("Durum adresi de ev ağında (özel IP) olmalı.")
    c = cfg_get()
    c["priz"] = {"ac": ac, "kapat": kapat, "durum": durum or ""}
    cfg_set(c)


def http_get(url, timeout=8):
    req = urllib.request.Request(url, headers={"User-Agent": "AETHRION-Kopru"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read(400).decode("utf-8", "replace")


def priz(action):
    p = cfg_get().get("priz") or {}
    key = {"ac": "ac", "aç": "ac", "kapat": "kapat", "durum": "durum"}.get(action.lower())
    if action.lower() in ("yeniden", "yeniden-baslat", "reset"):
        a = priz("kapat")
        time.sleep(5)
        return a + " · " + priz("ac")
    if not key:
        return "Kullanım: priz ac | kapat | durum | yeniden"
    url = p.get(key)
    if not url or not private_url(url):
        return "Akıllı priz tanımlı değil. Köprüde: --priz-ayarla <aç-adresi> <kapat-adresi> [<durum-adresi>]"
    try:
        status, body = http_get(url)
    except Exception as e:
        return "Priz yanıt vermedi: %s" % str(e)[:100]
    return "Priz %s: HTTP %s %s" % (key, status, re.sub(r"\s+", " ", body)[:120])


def rate_ok():
    now = time.time()
    _WAKES[:] = [t for t in _WAKES if now - t < 60]
    if len(_WAKES) >= MAX_WAKES_PER_MIN:
        return False
    _WAKES.append(now)
    return True


def wake(mac_text, repeats=3):
    mac = A.norm_mac(mac_text)
    if not mac:
        return "Kullanım: uyandir AA:BB:CC:DD:EE:FF"
    if mac not in allowed_macs():
        return "Bu MAC köprüde izinli değil. Köprü cihazında bir kez çalıştır: python3 aethrion_kopru.py --izin " + mac
    if not rate_ok():
        return "Çok sık uyandırma isteği (dakikada en fazla %d). Biraz bekle." % MAX_WAKES_PER_MIN
    last = ""
    for i in range(repeats):
        last = A.send_wol(mac)
        if i < repeats - 1:
            time.sleep(2)
    return last + " (%d kez gönderildi)" % repeats


def pc_ac(arg=""):
    """Tek tuş: izinli MAC'lere uyandırma sinyali + tanımlıysa akıllı prizi aç (BIOS 'AC gelince aç' ayarı için)."""
    macs = [A.norm_mac(arg)] if A.norm_mac(arg) else allowed_macs()
    if not macs:
        return "Köprüde izinli MAC yok. Köprü cihazında: python3 aethrion_kopru.py --izin AA:BB:CC:DD:EE:FF"
    out = []
    if (cfg_get().get("priz") or {}).get("ac"):
        out.append(priz("ac"))
        time.sleep(3)
    for m in macs:
        out.append(wake(m))
    return " | ".join(out)


def run_cmd(text):
    parts = str(text or "").strip().split(None, 1)
    cmd = parts[0].lower() if parts else ""
    arg = parts[1].strip() if len(parts) > 1 else ""
    if cmd == "ping":
        return "köprü çevrimiçi"
    if cmd in ("bilgi", "yardim", "yardım"):
        return "AETHRION Köprü · %s %s · Python %s · izinli MAC: %s · priz: %s" % (
            platform.system(), platform.release(), platform.python_version(),
            ", ".join(allowed_macs()) or "yok", "var" if (cfg_get().get("priz") or {}).get("ac") else "yok")
    if cmd in ("uyandir", "uyandır", "wake"):
        return wake(arg)
    if cmd in ("pc-ac", "pcac", "pc-aç"):
        return pc_ac(arg)
    if cmd == "priz":
        return priz(arg)
    return "Köprü yalnızca ping, bilgi, uyandir, pc-ac ve priz komutlarını işler (güvenlik gereği)."


def handle(c, rep):
    kind, text, cid = c.get("kind", "cmd"), str(c.get("text", "")), str(c.get("id", ""))
    if kind == "stop":
        return
    if kind != "cmd":
        rep.add("err", "Köprü yapay zekâ görevi çalıştırmaz; PC açıldıktan sonra masaüstü ajanına gönder.", cid)
        return
    print("📥 " + text[:120])
    try:
        reply = run_cmd(text)
    except Exception as e:  # tek komut köprüyü düşürmesin
        reply = "Hata: " + str(e)[:150]
    print("📤 " + reply[:200])
    rep.add("ok", reply, cid)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    if "--izin" in argv:
        print("İzin verildi: " + add_mac(argv[argv.index("--izin") + 1])); return 0
    if "--izin-kaldir" in argv:
        print("İzin kaldırıldı: " + remove_mac(argv[argv.index("--izin-kaldir") + 1])); return 0
    if "--priz-ayarla" in argv:
        i = argv.index("--priz-ayarla"); a = argv[i + 1:i + 4]
        if len(a) < 2:
            print("Kullanım: --priz-ayarla <aç-adresi> <kapat-adresi> [<durum-adresi>]"); return 2
        set_priz(*a); print("Priz kaydedildi."); return 0
    if "--durum" in argv:
        c = cfg_get(); print(json.dumps({"bagli": bool(A.load_config()), "izinli_mac": allowed_macs(), "priz": c.get("priz")}, ensure_ascii=False, indent=1)); return 0
    A.INSTALLATION_ID = A.get_installation_id()
    if "--yeniden-bagla" in argv:
        c = cfg_get(); c.pop("token", None); c.pop("name", None); cfg_set(c) if c else A.clear_config()
    print("AETHRION Uyandırma Köprüsü — evdeki sürekli açık cihazda çalışır.")
    saved = cfg_get()
    token, name = A.connect()
    keep = cfg_get()
    for k in ("izinli_mac", "priz"):
        if k in saved:
            keep[k] = saved[k]
    cfg_set(keep)
    A.STATE["token"] = token
    rep = A.Reporter(token)
    rep.add("state", "Köprü çevrimiçi · " + platform.node() + " · izinli MAC: " + (", ".join(allowed_macs()) or "yok"))
    if not allowed_macs():
        print("ℹ️ Uyandırılacak PC'nin MAC adresini tanımla:  python3 aethrion_kopru.py --izin AA:BB:CC:DD:EE:FF")
    print("✅ Hazır. Telefondan «PC'yi aç» komutu bekleniyor…")
    while True:
        try:
            r = A.call("aethrionDeskPull", {"token": token, "state": "köprü", "platform": A.plat()}, timeout=20)
            for c in (r or {}).get("commands", []):
                handle(c, rep)
            rep.flush()
        except RuntimeError as e:
            if "OTURUM_KAPALI" in str(e):
                print("🔒 Oturum kapalı; yeniden bağlanıyor…")
                c = cfg_get(); c.pop("token", None); cfg_set(c); token, name = A.connect(); keep = cfg_get(); keep.update({k: c[k] for k in ("izinli_mac", "priz") if k in c}); cfg_set(keep); rep = A.Reporter(token); continue
            print("⚠️ " + str(e)); time.sleep(4)
        except KeyboardInterrupt:
            print("\nKöprü kapatıldı."); return 0
        time.sleep(2)


if __name__ == "__main__":
    sys.exit(main())
