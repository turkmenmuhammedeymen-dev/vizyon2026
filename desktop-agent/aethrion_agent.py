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
import datetime, getpass, json, os, platform, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, webbrowser, uuid

APP_ID = "Dr9SODgMburZ54QvC8RnIHc9dbjreozBbKLOpMjX"
JS_KEY = "dCXRvnEcCcOFvpzVDAV9AAJnYvdrqaP1JFRkJzvv"
SERVER = os.environ.get("AETHRION_PARSE_SERVER", "https://parseapi.back4app.com").rstrip("/")
HOME = os.path.join(os.path.expanduser("~"), "AETHRION")
SHOTS = os.path.join(HOME, "ekran-goruntuleri")
READ_ONLY = {"ping", "bilgi", "yardim"}
APPROVE_TIMEOUT = 60
INSTALLATION_ID_FILE = os.path.join(HOME, ".parse-installation-id")
INSTALLATION_ID = None
SAFE_HOTKEYS = {"ctrl+c", "ctrl+v", "ctrl+x", "ctrl+z", "ctrl+y", "ctrl+a", "ctrl+s", "ctrl+f", "alt+tab", "shift+tab", "enter", "esc", "tab", "space", "up", "down", "left", "right", "home", "end", "pageup", "pagedown", "backspace", "delete"}


def get_installation_id():
    """Return a stable, unique Parse installation ID for this desktop device."""
    os.makedirs(HOME, exist_ok=True)
    try:
        with open(INSTALLATION_ID_FILE, "r", encoding="ascii") as f:
            saved = f.read().strip()
        return str(uuid.UUID(saved))
    except (OSError, ValueError, AttributeError):
        value = str(uuid.uuid4())
        with open(INSTALLATION_ID_FILE, "w", encoding="ascii") as f:
            f.write(value)
        return value


def call(fn, params, token=None):
    headers = {"X-Parse-Application-Id": APP_ID, "X-Parse-Javascript-Key": JS_KEY, "Content-Type": "application/json"}
    if INSTALLATION_ID:
        headers["X-Parse-Installation-Id"] = INSTALLATION_ID
    if token:
        headers["X-Parse-Session-Token"] = token
    req = urllib.request.Request(
        SERVER + "/functions/" + fn, data=json.dumps(params).encode("utf-8"), method="POST",
        headers=headers)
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
    global INSTALLATION_ID
    print("AETHRION hesabınla giriş yap (siteyle aynı hesap).")
    email = input("E-posta: ").strip()
    password = getpass.getpass("Şifre (yazarken görünmez): ")
    INSTALLATION_ID = get_installation_id()
    r = call("aethrionLoginWithEmail", {"email": email, "password": password, "installationId": INSTALLATION_ID})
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
        "yaz <metin> | tus <ctrl+c gibi> | tikla <x> <y> | dosyalar | eposta <alıcı> | <konu> | <metin> | "
        "takvim <başlık> | <YYYY-AA-GG SS:DD> | <dakika> | kapat")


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
    if not ask("Siteden komut: «%s». Çalıştırılsın mı?" % text[:200]):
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
            g = need_gui(); combo = "+".join(k.strip() for k in arg.lower().split("+") if k.strip())
            if not combo or combo not in SAFE_HOTKEYS:
                return "Bu tuş kombinasyonuna izin verilmiyor. İzinli örnekler: " + ", ".join(sorted(SAFE_HOTKEYS)), False
            keys = combo.split("+")
            g.hotkey(*keys); return "Tuş gönderildi: " + combo, False
        if cmd == "tikla":
            g = need_gui(); xy = arg.split()
            x, y = int(xy[0]), int(xy[1]); w, h = g.size()
            if not (0 <= x < w and 0 <= y < h): return "Koordinat ekran dışında.", False
            g.click(x, y); return "Tıklandı: %d,%d" % (x, y), False
        if cmd == "eposta":  # varsayılan e-posta uygulamasında TASLAK açar; göndermek sana kalır
            to, subj, body = (arg.split("|") + ["", "", ""])[:3]
            to = to.strip()
            if not re.match(r"^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$", to):
                return "Alıcı adresi geçersiz. Örnek: eposta ali@site.com | Konu | Mesaj", False
            q = "subject=%s&body=%s" % (urllib.parse.quote(subj.strip()[:200]), urllib.parse.quote(body.strip()[:1500]))
            webbrowser.open("mailto:%s?%s" % (urllib.parse.quote(to), q))
            return "E-posta taslağı açıldı (göndermedim, kontrol edip sen gönder).", False
        if cmd == "takvim":  # .ics dosyası üretir ve takvim uygulamasında açar
            title, when, mins = (arg.split("|") + ["", "", "60"])[:3]
            start = datetime.datetime.strptime(when.strip(), "%Y-%m-%d %H:%M")
            dur = max(5, min(int(mins.strip() or "60"), 1440))
            end = start + datetime.timedelta(minutes=dur)
            clean = re.sub(r"[\r\n,;\\]", " ", title.strip())[:120] or "AETHRION etkinliği"
            fmt = "%Y%m%dT%H%M%S"
            ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//AETHRION//TR\r\nBEGIN:VEVENT\r\nUID:%s@aethrion\r\nDTSTAMP:%sZ\r\nDTSTART:%s\r\nDTEND:%s\r\nSUMMARY:%s\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n" % (
                int(time.time()), datetime.datetime.utcnow().strftime(fmt), start.strftime(fmt), end.strftime(fmt), clean)
            os.makedirs(HOME, exist_ok=True)
            path = os.path.join(HOME, time.strftime("etkinlik-%Y%m%d-%H%M%S.ics"))
            with open(path, "w", encoding="utf-8", newline="") as f: f.write(ics)
            if platform.system() == "Windows": os.startfile(path)
            elif platform.system() == "Darwin": subprocess.Popen(["open", path])
            else: subprocess.Popen(["xdg-open", path])
            return "Takvim etkinliği hazırlandı ve açıldı: " + path, False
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
    code = 0
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nAjan kapatıldı.")
    except RuntimeError as e:
        print("Hata: " + str(e)); code = 1
    if getattr(sys, "frozen", False):  # çift tıklanan program penceresi hemen kapanmasın
        try: input("\nKapatmak için Enter'a bas…")
        except Exception: pass
    sys.exit(code)
