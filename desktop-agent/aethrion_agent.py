#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AETHRION Masaüstü Ajanı — bilgisayarında çalışan, siteyle eşleşen yardımcı program.

Güvenlik ilkeleri
  * Yalnızca senin hesabınla giriş yapar ve sitede ürettiğin tek kullanımlık kodla eşleşir.
  * Siteden gelen her eylem bu pencerede senden ONAY ister (E/H). Onay yoksa yapılmaz.
  * Gizli bilgi göndermez; yalnızca komut sonucunu (kısa metin) siteye yanıtlar.
  * Çıkmak için Ctrl+C. Fare sol-üst köşeye götürülürse otomasyon durur (pyautogui güvenliği).
Gerekli: Python 3.8+. İsteğe bağlı (fare/klavye/ekran görüntüsü için): pip install pyautogui pillow
"""
import getpass, json, os, platform, subprocess, sys, time, urllib.error, urllib.request, webbrowser

APP_ID = "Dr9SODgMburZ54QvC8RnIHc9dbjreozBbKLOpMjX"
JS_KEY = "dCXRvnEcCcOFvpzVDAV9AAJnYvdrqaP1JFRkJzvv"
SERVER = os.environ.get("AETHRION_PARSE_SERVER", "https://parseapi.back4app.com").rstrip("/")
HOME = os.path.join(os.path.expanduser("~"), "AETHRION")
SHOTS = os.path.join(HOME, "ekran-goruntuleri")
READ_ONLY = {"ping", "bilgi", "yardim"}
APPROVE_TIMEOUT = 60
AUTO = {"mode": "ask"}  # ask | safe (ac/ekran otomatik) 


def call(fn, params, token=None):
    req = urllib.request.Request(
        SERVER + "/functions/" + fn, data=json.dumps(params).encode("utf-8"), method="POST",
        headers={"X-Parse-Application-Id": APP_ID, "X-Parse-Javascript-Key": JS_KEY, "Content-Type": "application/json",
                 **({"X-Parse-Session-Token": token} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode("utf-8")).get("result")
    except urllib.error.HTTPError as e:
        try:
            msg = json.loads(e.read().decode("utf-8")).get("error", "")
        except Exception:
            msg = ""
        raise RuntimeError(msg or "Sunucu hatası (%s)" % e.code)
    except urllib.error.URLError:
        raise RuntimeError("Sunucuya bağlanılamadı. İnternetini kontrol et.")


def login():
    print("AETHRION hesabınla giriş yap (siteyle aynı hesap).")
    email = input("E-posta: ").strip()
    password = getpass.getpass("Şifre (yazarken görünmez): ")
    r = call("aethrionLoginWithEmail", {"email": email, "password": password})
    if not r or not r.get("success") or not r.get("sessionToken"):
        raise RuntimeError((r or {}).get("error") or "Giriş başarısız.")
    return r["sessionToken"]


def ask(question):
    """Yerel onay. Zaman aşımı veya H = reddet."""
    print("\n❓ " + question)
    end = time.time() + APPROVE_TIMEOUT
    try:
        if os.name == "nt":
            import msvcrt
            sys.stdout.write("Onaylıyor musun? (E/H): "); sys.stdout.flush()
            while time.time() < end:
                if msvcrt.kbhit():
                    ch = msvcrt.getwch().lower(); print(ch); return ch in ("e", "y")
                time.sleep(0.1)
            print("(zaman aşımı)"); return False
        import select
        sys.stdout.write("Onaylıyor musun? (E/H): "); sys.stdout.flush()
        ready, _, _ = select.select([sys.stdin], [], [], APPROVE_TIMEOUT)
        if not ready:
            print("(zaman aşımı)"); return False
        return sys.stdin.readline().strip().lower() in ("e", "evet", "y", "yes")
    except Exception:
        return False


def need_gui():
    try:
        import pyautogui  # noqa
        pyautogui.FAILSAFE = True
        return pyautogui
    except Exception:
        raise RuntimeError("Bu komut için pyautogui gerekir: pip install pyautogui pillow")


def safe_url(u):
    u = u.strip()
    if not (u.startswith("https://") or u.startswith("http://")) or len(u) > 500 or any(c in u for c in "\r\n \t\"'<>"):
        raise RuntimeError("Yalnızca http/https adresleri açılır.")
    return u


APP_ALLOW = {  # yalnızca bu uygulamalar adıyla açılır
    "hesap makinesi": {"Windows": ["calc.exe"], "Darwin": ["open", "-a", "Calculator"], "Linux": ["gnome-calculator"]},
    "not defteri": {"Windows": ["notepad.exe"], "Darwin": ["open", "-a", "TextEdit"], "Linux": ["gedit"]},
    "dosya gezgini": {"Windows": ["explorer.exe"], "Darwin": ["open", HOME], "Linux": ["xdg-open", HOME]},
}
HELP = ("Komutlar: ping | bilgi | ac <https adresi> | uygulama <hesap makinesi|not defteri|dosya gezgini> | ekran | "
        "yaz <metin> | tus <ctrl+c gibi> | tikla <x> <y> | dosyalar | kapat")


def run_command(text):
    """(yanıt, ajanı_durdur) döner. Onay gerektiren eylemler burada sorulur."""
    parts = text.strip().split(None, 1)
    if not parts:
        return "Boş komut.", False
    cmd, arg = parts[0].lower(), (parts[1].strip() if len(parts) > 1 else "")
    if cmd == "ping":
        return "pong · " + platform.node(), False
    if cmd in ("yardim", "yardım", "help"):
        return HELP, False
    if cmd == "bilgi":
        return "%s %s · Python %s · ana klasör %s" % (platform.system(), platform.release(), platform.python_version(), HOME), False
    if cmd == "kapat":
        return "Ajan kapatılıyor.", True
    safe_auto = AUTO["mode"] == "safe" and cmd in ("ac", "ekran", "dosyalar")
    if not safe_auto and not ask("Siteden komut: «%s». Çalıştırılsın mı?" % text[:200]):
        return "Kullanıcı onaylamadı; hiçbir şey yapılmadı.", False
    try:
        if cmd == "ac":
            webbrowser.open(safe_url(arg)); return "Açıldı: " + arg, False
        if cmd == "uygulama":
            spec = APP_ALLOW.get(arg.lower())
            if not spec or platform.system() not in spec:
                return "İzinli uygulamalar: " + ", ".join(APP_ALLOW), False
            subprocess.Popen(spec[platform.system()]); return "Açıldı: " + arg, False
        if cmd == "ekran":
            g = need_gui(); os.makedirs(SHOTS, exist_ok=True)
            path = os.path.join(SHOTS, time.strftime("ekran-%Y%m%d-%H%M%S.png")); g.screenshot(path)
            return "Ekran görüntüsü bilgisayarına kaydedildi: " + path, False
        if cmd == "yaz":
            g = need_gui(); g.write(arg[:500], interval=0.02); return "Yazıldı (%d karakter)." % len(arg[:500]), False
        if cmd == "tus":
            g = need_gui(); keys = [k.strip() for k in arg.lower().split("+") if k.strip()][:4]
            if not keys: return "Tuş belirtilmedi.", False
            g.hotkey(*keys); return "Tuş gönderildi: " + "+".join(keys), False
        if cmd == "tikla":
            g = need_gui(); xy = arg.split()
            x, y = int(xy[0]), int(xy[1]); w, h = g.size()
            if not (0 <= x < w and 0 <= y < h): return "Koordinat ekran dışında.", False
            g.click(x, y); return "Tıklandı: %d,%d" % (x, y), False
        if cmd == "dosyalar":
            os.makedirs(HOME, exist_ok=True)
            names = sorted(os.listdir(HOME))[:50]
            return ("AETHRION klasörü: " + (", ".join(names) if names else "(boş)")), False
    except (ValueError, IndexError):
        return "Komut biçimi hatalı. " + HELP, False
    except Exception as e:
        return "Komut çalışmadı: " + str(e)[:200], False
    return "Bilinmeyen komut. " + HELP, False


def main():
    if "--oto-guvenli" in sys.argv:
        AUTO["mode"] = "safe"
    print("AETHRION Masaüstü Ajanı\n" + "-" * 28)
    token = login()
    print("✅ Giriş yapıldı.")
    print("Sitede: JARVIS → 🖥️ Masaüstü düğmesine bas, çıkan kodu buraya yaz.")
    code = input("Eşleştirme kodu: ").strip()
    label = ("Masaüstü · " + platform.node())[:40]
    call("aethrionPairClaim", {"code": code, "label": label}, token)
    print("✅ Eşleşti. Siteden komut bekleniyor… (çıkmak için Ctrl+C)")
    while True:
        try:
            r = call("aethrionPairPull", {"code": code}, token)
            for c in (r or {}).get("commands", []):
                print("\n📥 " + c.get("text", "")[:200])
                reply, stop = run_command(c.get("text", ""))
                print("📤 " + reply)
                call("aethrionPairReply", {"code": code, "forId": c.get("id", 0), "text": reply}, token)
                if stop:
                    call("aethrionPairClose", {"code": code}, token); return
        except RuntimeError as e:
            msg = str(e)
            if "süresi doldu" in msg or "bulunamadı" in msg:
                print("Eşleştirme sona erdi."); return
            print("⚠️ " + msg)
            time.sleep(4)
        time.sleep(1.5)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nAjan kapatıldı.")
    except RuntimeError as e:
        print("Hata: " + str(e)); sys.exit(1)
