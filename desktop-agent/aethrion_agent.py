#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AETHRION Masaüstü Ajanı v2 — bilgisayarında çalışan, hesabınla eşleşen yardımcı program.

Güvenlik ilkeleri
  * Yalnızca senin hesabınla giriş yapar ve sitede ürettiğin tek kullanımlık kodla eşleşir.
  * Siteden gelen her eylem bu pencerede senden ONAY ister (E/H). Onay yoksa yapılmaz.
  * Gizli bilgi göndermez; yalnızca komut sonucunu (kısa metin) siteye yanıtlar.
  * Çıkmak için Ctrl+C. Fare sol-üst köşeye götürülürse otomasyon durur (pyautogui güvenliği).
Gerekli: Python 3.8+. İsteğe bağlı (fare/klavye/ekran görüntüsü için): pip install pyautogui pillow
"""
import array, base64, collections, datetime, getpass, http.client, io, json, unicodedata, os, platform, re, socket, ssl, subprocess, sys, threading, time, wave, urllib.error, urllib.parse, urllib.request, webbrowser, uuid

APP_ID = "Dr9SODgMburZ54QvC8RnIHc9dbjreozBbKLOpMjX"
JS_KEY = "dCXRvnEcCcOFvpzVDAV9AAJnYvdrqaP1JFRkJzvv"
SERVER = os.environ.get("AETHRION_PARSE_SERVER", "https://parseapi.back4app.com").rstrip("/")
HOME = os.path.join(os.path.expanduser("~"), "AETHRION")
SHOTS = os.path.join(HOME, "ekran-goruntuleri")
READ_ONLY = {"ping", "bilgi", "yardim"}
APPROVE_TIMEOUT = 60
INSTALLATION_ID_FILE = os.path.join(HOME, ".parse-installation-id")
INSTALLATION_ID = None
SAFE_HOTKEYS = {"ctrl+w", "ctrl+t", "ctrl+l", "ctrl+n", "ctrl+d", "ctrl+p", "ctrl+shift+t", "ctrl+tab", "f5", "f11", "ctrl+c", "ctrl+v", "ctrl+x", "ctrl+z", "ctrl+y", "ctrl+a", "ctrl+s", "ctrl+f", "alt+tab", "shift+tab", "enter", "esc", "tab", "space", "up", "down", "left", "right", "home", "end", "pageup", "pagedown", "backspace", "delete",
                "ctrl+r", "ctrl+shift+n", "ctrl+shift+tab", "ctrl+home", "ctrl+end", "ctrl+k", "ctrl+e", "ctrl+b", "ctrl+i", "ctrl+u", "ctrl+o", "ctrl+shift+v", "ctrl+plus", "ctrl+minus", "ctrl+0", "alt+left", "alt+right", "f2", "f3", "f6", "shift+enter", "ctrl+enter", "ctrl+shift+s", "ctrl+shift+z", "shift+home", "shift+end", "ctrl+left", "ctrl+right", "ctrl+backspace", "win+d", "command+tab", "command+c", "command+v", "command+x", "command+z", "command+a", "command+s", "command+f", "command+l", "command+t", "command+w"}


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


def call(fn, params, token=None, timeout=75):
    """Back4App isteği. Ağ hatalarını uygulamayı kapatan traceback yerine RuntimeError'a çevirir.
    POST istekleri otomatik tekrar edilmez: zaman aşımında sunucu işlemi tamamlamış olabilir."""
    headers = {"X-Parse-Application-Id": APP_ID, "X-Parse-Javascript-Key": JS_KEY, "Content-Type": "application/json"}
    if INSTALLATION_ID:
        headers["X-Parse-Installation-Id"] = INSTALLATION_ID
    if token:
        headers["X-Parse-Session-Token"] = token
    req = urllib.request.Request(
        SERVER + "/functions/" + fn, data=json.dumps(params).encode("utf-8"), method="POST",
        headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            payload = json.loads(r.read().decode("utf-8"))
            if not isinstance(payload, dict):
                raise RuntimeError("Sunucudan beklenmeyen yanıt alındı.")
            result = payload.get("result")
            if not isinstance(result, dict):
                raise RuntimeError("Sunucu yanıtı eksik veya beklenen biçimde değil (%s)." % fn)
            return result
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode("utf-8"))
            msg = body.get("error", "") if isinstance(body, dict) else ""
        except Exception:
            msg = ""
        raise RuntimeError(msg or "Sunucu hatası (%s)." % e.code)
    except (TimeoutError, socket.timeout):
        raise RuntimeError("Sunucu yanıtı zaman aşımına uğradı (%s sn). Ajan kapanmadı; bağlantı düzelince yeniden deneyebilirsin." % timeout)
    except urllib.error.URLError as e:
        reason = getattr(e, "reason", None)
        if isinstance(reason, (TimeoutError, socket.timeout)) or "timed out" in str(reason).lower():
            raise RuntimeError("Sunucu bağlantısı zaman aşımına uğradı. Ajan çalışmaya devam ediyor.")
        raise RuntimeError("Sunucuya bağlanılamadı. İnternetini kontrol et.")
    except (ssl.SSLError, http.client.HTTPException) as e:
        raise RuntimeError("Güvenli bağlantı kesildi: %s" % str(e)[:120])
    except OSError as e:
        if "timed out" in str(e).lower():
            raise RuntimeError("Sunucu bağlantısı zaman aşımına uğradı. Ajan çalışmaya devam ediyor.")
        raise RuntimeError("Ağ bağlantısı kesildi: %s" % str(e)[:120])
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise RuntimeError("Sunucudan okunamayan yanıt geldi; ajan kapatılmadı.")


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
        # Fareyi köşeye götürmek görevi KESMEZ (insan fareyi oynatabilir); durdurma: Esc×2 / «dur» komutu.
        pyautogui.FAILSAFE = False
        pyautogui.PAUSE = 0.05
        return pyautogui
    except Exception:
        raise RuntimeError("Bu komut için pyautogui gerekir: pip install pyautogui pillow")


def safe_url(u):
    u = u.strip()
    if not (u.startswith("https://") or u.startswith("http://")) or len(u) > 500 or any(c in u for c in "\r\n \t\"'<>"):
        raise RuntimeError("Yalnızca http/https adresleri açılır.")
    return u


APP_ALLOW = {  # yalnızca bu uygulamalar adıyla açılır
    "hesap makinesi": {"Windows": ["calc.exe"], "Darwin": ["open", "-a", "Calculator"], "Linux": [["gnome-calculator"], ["galculator"], ["mate-calc"], ["kcalc"], ["xfce4-calculator"], ["qalculate-gtk"]]},
    "not defteri": {"Windows": ["notepad.exe"], "Darwin": ["open", "-a", "TextEdit"], "Linux": [["gedit"], ["xed"], ["mousepad"], ["pluma"], ["kate"], ["gnome-text-editor"], ["kwrite"]]},
    "dosya gezgini": {"Windows": ["explorer.exe"], "Darwin": ["open", HOME], "Linux": ["xdg-open", HOME]},
}
QUICK_CMDS = ("ac", "uygulama", "ekran", "medya", "sistem")  # «hızlı mod»: yalnızca bu düşük riskli komutlar onaysız çalışabilir (PC sahibinin açık izniyle)


def quick_enabled():
    return bool(load_config().get("quick"))


def set_quick(value):
    cfg = load_config()
    if cfg:
        cfg["quick"] = bool(value)
        save_config(cfg)


def remote_approve_enabled():
    return bool(load_config().get("remote_approve"))


def set_remote_approve(v):
    cfg = load_config()
    if cfg:
        cfg["remote_approve"] = bool(v)
        save_config(cfg)


def live_view_enabled():
    return bool(load_config().get("live_view"))


def set_live_view(v):
    cfg = load_config()
    if cfg:
        cfg["live_view"] = bool(v)
        save_config(cfg)


def power_enabled():
    return bool(load_config().get("power"))


def set_power(v):
    cfg = load_config()
    if cfg:
        cfg["power"] = bool(v)
        save_config(cfg)


POWER_ACTIONS = ("kapat", "yeniden", "uyku", "hazirda", "kilitle", "oturumu-kapat", "iptal")


def power_action(action):
    """Güç işlemleri: ZORLAMASIZ (uygulamalar kaydetmeyi sorabilir), kapat/yeniden için 60 sn geri sayım (iptal edilebilir)."""
    a = (action or "").strip().lower().replace("ı", "i").replace("ü", "u").replace(" ", "-")
    a = {"yeniden-baslat": "yeniden", "restart": "yeniden", "uyut": "uyku", "sleep": "uyku", "lock": "kilitle",
         "oturumu-kapat": "oturumu-kapat", "cikis": "oturumu-kapat", "hazirda-beklet": "hazirda", "kapat": "kapat"}.get(a, a)
    if a not in POWER_ACTIONS:
        return "Kullanım: guc kapat | yeniden | uyku | hazirda | kilitle | oturumu-kapat | iptal"
    sysname = platform.system()
    try:
        if sysname == "Windows":
            table = {"kapat": ["shutdown", "/s", "/t", "60"], "yeniden": ["shutdown", "/r", "/t", "60"], "iptal": ["shutdown", "/a"],
                     "uyku": ["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"], "hazirda": ["shutdown", "/h"],
                     "kilitle": ["rundll32.exe", "user32.dll,LockWorkStation"], "oturumu-kapat": ["shutdown", "/l"]}
        elif sysname == "Darwin":
            table = {"kapat": ["osascript", "-e", 'tell application "System Events" to shut down'],
                     "yeniden": ["osascript", "-e", 'tell application "System Events" to restart'],
                     "uyku": ["pmset", "sleepnow"], "hazirda": ["pmset", "sleepnow"], "kilitle": ["pmset", "displaysleepnow"],
                     "oturumu-kapat": ["osascript", "-e", 'tell application "System Events" to log out']}
        else:
            table = {"kapat": ["systemctl", "poweroff"], "yeniden": ["systemctl", "reboot"], "uyku": ["systemctl", "suspend"],
                     "hazirda": ["systemctl", "hibernate"], "kilitle": ["loginctl", "lock-session"],
                     "oturumu-kapat": ["loginctl", "terminate-user", os.environ.get("USER", "")],
                     "iptal": ["systemctl", "--version"]}
        cmdline = table.get(a)
        if not cmdline:
            return "Bu sistemde desteklenmiyor."
        if a == "iptal" and sysname != "Windows":
            return "Bu sistemde geri sayım yok; kapatma iptal edilemez."
        subprocess.Popen(cmdline)
    except Exception as exc:
        return "Güç işlemi başarısız: %s" % exc
    msgs = {"kapat": "Kapatma başlatıldı (Windows'ta 60 sn geri sayım; telefondan «kapatmayı iptal et» yazabilirsin). Açık uygulamalar kaydetmeyi sorabilir; zorla kapatılmaz.",
            "yeniden": "Yeniden başlatma başlatıldı (Windows'ta 60 sn geri sayım; iptal edilebilir). Zorlanmaz.",
            "uyku": "Uykuya alınıyor. Geri açmak için telefondan «PC'yi uyandır» veya klavye/güç düğmesi.",
            "hazirda": "Hazırda bekletme (hibernate) başlatıldı. Uyandırma: güç düğmesi / Wake-on-LAN (donanıma bağlı).",
            "kilitle": "Ekran kilitlendi.", "oturumu-kapat": "Oturum kapatılıyor.", "iptal": "Bekleyen kapatma/yeniden başlatma iptal edildi."}
    return msgs[a]


# ======================================================================== Stream Deck: medya tuşları ve sistem durumu
MEDIA_ACTIONS = ("vol_up", "vol_down", "mute", "play_pause", "next", "prev")
_WIN_MEDIA_KEYS = {"vol_up": "volumeup", "vol_down": "volumedown", "mute": "volumemute", "play_pause": "playpause", "next": "nexttrack", "prev": "prevtrack"}


def media_plan(action, sysname, which=None):
    """Medya eylemini işletim sistemine göre bir plana çevirir (test edilebilir, çalıştırmaz).
    ("key", tuş, tekrar) | ("argv", [komut…]) | ("none", açıklama) | None (geçersiz eylem)."""
    a = str(action or "").strip().lower().replace("-", "_")
    if a not in MEDIA_ACTIONS:
        return None
    which = which or (lambda n: None)
    if sysname == "Windows":
        return ("key", _WIN_MEDIA_KEYS[a], 5 if a in ("vol_up", "vol_down") else 1)
    if sysname == "Darwin":
        ap = {"vol_up": "set volume output volume ((output volume of (get volume settings)) + 6)",
              "vol_down": "set volume output volume ((output volume of (get volume settings)) - 6)",
              "mute": "set volume output muted (not (output muted of (get volume settings)))"}.get(a)
        return ("argv", ["osascript", "-e", ap]) if ap else ("none", "macOS'ta bu medya tuşu için sistem desteği yok (ses düzeyi ve sessiz çalışır).")
    if a in ("play_pause", "next", "prev"):
        return ("argv", ["playerctl", {"play_pause": "play-pause", "next": "next", "prev": "previous"}[a]]) if which("playerctl") else ("none", "Linux'ta medya kontrolü için playerctl kurulu olmalı.")
    if which("pactl"):
        return ("argv", ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "toggle"] if a == "mute" else ["pactl", "set-sink-volume", "@DEFAULT_SINK@", "+5%" if a == "vol_up" else "-5%"])
    if which("amixer"):
        return ("argv", ["amixer", "-q", "sset", "Master", "toggle"] if a == "mute" else ["amixer", "-q", "sset", "Master", "5%+" if a == "vol_up" else "5%-"])
    return ("none", "Linux'ta ses kontrolü için pactl veya amixer gerekir.")


def media_action(action):
    import shutil
    plan = media_plan(action, platform.system(), shutil.which)
    if plan is None:
        return "Kullanım: medya " + "|".join(MEDIA_ACTIONS)
    try:
        if plan[0] == "key":
            g = need_gui(); g.press(plan[1], presses=plan[2], interval=0.03)
        elif plan[0] == "argv":
            subprocess.run(plan[1], timeout=6, check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            return plan[1]
    except Exception as exc:
        return "Medya komutu çalışmadı: " + str(exc)[:160]
    return "Medya: " + str(action)


def mem_used_pct_from_meminfo(text):
    """/proc/meminfo metninden kullanılan bellek yüzdesi (yoksa None)."""
    vals = {}
    for line in str(text or "").splitlines():
        m = re.match(r"^(\w+):\s+(\d+)", line)
        if m:
            vals[m.group(1)] = int(m.group(2))
    total = vals.get("MemTotal"); avail = vals.get("MemAvailable")
    if not total or avail is None:
        return None
    return max(0, min(100, int(round(100.0 * (total - avail) / total))))


def cpu_pct_from_stat(first, second):
    """İki /proc/stat 'cpu' satırından CPU kullanım yüzdesi (yoksa None)."""
    def parse(line):
        parts = str(line or "").split()
        if not parts or parts[0] != "cpu":
            return None
        nums = [int(x) for x in parts[1:9] if x.isdigit()]
        return (sum(nums), nums[3] + (nums[4] if len(nums) > 4 else 0)) if len(nums) >= 4 else None
    a, b = parse(first), parse(second)
    if not a or not b or b[0] <= a[0]:
        return None
    return max(0, min(100, int(round(100.0 * (1 - (b[1] - a[1]) / float(b[0] - a[0]))))))


def system_stats():
    """CPU/RAM/pil yüzdeleri; alınamayan alan None. Yalnızca standart kütüphane."""
    out = {"os": platform.system(), "cpu": None, "ram": None, "batt": None, "charging": None}
    try:
        sysname = platform.system()
        if sysname == "Linux":
            def stat_line():
                with open("/proc/stat", encoding="utf-8") as f:
                    return f.readline()
            a = stat_line(); time.sleep(0.25); b = stat_line()
            out["cpu"] = cpu_pct_from_stat(a, b)
            with open("/proc/meminfo", encoding="utf-8") as f:
                out["ram"] = mem_used_pct_from_meminfo(f.read())
            for base in ("/sys/class/power_supply/BAT0", "/sys/class/power_supply/BAT1"):
                if os.path.exists(base + "/capacity"):
                    out["batt"] = int(open(base + "/capacity").read().strip())
                    out["charging"] = open(base + "/status").read().strip().lower() in ("charging", "full")
                    break
        elif sysname == "Windows":
            import ctypes

            class MEM(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong), ("a", ctypes.c_ulonglong), ("b", ctypes.c_ulonglong),
                            ("c", ctypes.c_ulonglong), ("d", ctypes.c_ulonglong), ("e", ctypes.c_ulonglong), ("f", ctypes.c_ulonglong), ("g", ctypes.c_ulonglong)]

            class PWR(ctypes.Structure):
                _fields_ = [("ac", ctypes.c_ubyte), ("flag", ctypes.c_ubyte), ("pct", ctypes.c_ubyte), ("r", ctypes.c_ubyte), ("life", ctypes.c_ulong), ("full", ctypes.c_ulong)]

            class FT(ctypes.Structure):
                _fields_ = [("lo", ctypes.c_ulong), ("hi", ctypes.c_ulong)]

            m = MEM(); m.dwLength = ctypes.sizeof(MEM); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); out["ram"] = int(m.dwMemoryLoad)
            pw = PWR()
            if ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(pw)) and pw.pct <= 100:
                out["batt"] = int(pw.pct); out["charging"] = pw.ac == 1

            def times():
                i, k, u = FT(), FT(), FT(); ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(i), ctypes.byref(k), ctypes.byref(u))
                v = lambda x: (x.hi << 32) | x.lo
                return v(i), v(k) + v(u)
            i1, t1 = times(); time.sleep(0.25); i2, t2 = times()
            if t2 > t1:
                out["cpu"] = max(0, min(100, int(round(100.0 * (1 - float(i2 - i1) / float(t2 - t1))))))
        elif sysname == "Darwin":
            r = subprocess.run(["pmset", "-g", "batt"], capture_output=True, text=True, timeout=4).stdout
            m = re.search(r"(\d+)%", r)
            if m:
                out["batt"] = int(m.group(1)); out["charging"] = "charging" in r.lower() and "discharging" not in r.lower()
            vm = subprocess.run(["vm_stat"], capture_output=True, text=True, timeout=4).stdout
            pg = {k: int(v) for k, v in re.findall(r"Pages (\w[\w ]*?):\s+(\d+)\.", vm)}
            free = pg.get("free", 0) + pg.get("inactive", 0) + pg.get("speculative", 0); tot = sum(pg.values())
            if tot:
                out["ram"] = max(0, min(100, int(round(100.0 * (1 - free / float(tot))))))
    except Exception:
        pass
    return out


def ensure_quick_choice():
    """İlk bağlanmada bir kez sorar: telefondan gelen DÜŞÜK RİSKLİ komutlar onaysız çalışsın mı? (Zaman aşımı = kaydetme)."""
    if "--hizli" in sys.argv:
        set_quick(True); return
    if "--hizli-kapat" in sys.argv:
        set_quick(False); return
    if "--guc-izni" in sys.argv:
        set_power(True); return
    if "--guc-izni-kapat" in sys.argv:
        set_power(False); return
    if "--uzak-onay" in sys.argv:
        set_remote_approve(True)
    if "--uzak-onay-kapat" in sys.argv:
        set_remote_approve(False)
    if "--canli-izin" in sys.argv:
        set_live_view(True)
    if "--canli-izin-kapat" in sys.argv:
        set_live_view(False)
    cfg = load_config()
    if not cfg or ("quick" in cfg and "power" in cfg and "remote_approve" in cfg and "live_view" in cfg) or sys.stdin is None or not sys.stdin.isatty():
        return
    if "quick" in cfg:
        ok = bool(cfg.get("quick"))
    else:
      ok = ask("HIZLI MOD: Telefondan/siteden gelen yalnızca düşük riskli komutlar (site açma, izinli uygulama açma, ekran görüntüsü) "
             "sormadan çalışsın mı? Yazma, tıklama, tuş, kabuk komutu ve görevler HER ZAMAN onay ister. Sonradan --hizli-kapat ile kapatabilirsin.")
      set_quick(ok)
    ok2 = ask("GÜÇ İZNİ: Telefondan gelen kapat / yeniden başlat / uyku / kilitle komutları (sen başında değilken de) sormadan çalışsın mı? "
              "Kapatma ZORLAMASIZdır (kaydedilmemiş işler için uygulamalar sorar) ve 60 sn içinde iptal edilebilir. Sonradan --guc-izni-kapat ile kapatabilirsin.")
    set_power(ok2)
    if "remote_approve" not in cfg:
        set_remote_approve(ask("UZAKTAN ONAY: Sen evden uzaktayken telefondan verdiğin görevlerde, ajanın sorduğu onayları (tıklama, yazma, tuş…) telefondan «evet/hayır» ile verebilesin mi? "
                               "Kabuk/terminal komutları HER ZAMAN yalnızca bu bilgisayarda onaylanır. Sonradan --uzak-onay-kapat ile kapatabilirsin."))
    if "live_view" not in cfg:
        set_live_view(ask("CANLI EKRAN: Telefondan «Canlı ekran»ı açtığında bu bilgisayarın ekranı (yalnızca sen açtığın sürece, hesabına özel) telefonda izlenebilsin mi? "
                          "İzlenirken burada uyarı görünür. Sonradan --canli-izin-kapat ile kapatabilirsin."))


HELP = ("Komutlar: ping | bilgi | mac | wol-durum | wol-hazirla | wol-izin <MAC> | wol-izin-kaldir <MAC> | uyandir <MAC> | uzak-kontrol-hazirla | uzak-kontrol-kapat | uygulama aç | telefon aç | kumanda aç | ollama kur|model | guc kapat|yeniden|uyku|hazirda|kilitle|oturumu-kapat|iptal | ac <https adresi> | baslat <program> | dosya <yol> | uygulama <hesap makinesi|not defteri|dosya gezgini> | ekran | "
        "medya vol_up|vol_down|mute|play_pause|next|prev | sistem | yaz <metin> | tus <ctrl+c gibi> | tikla <x> <y> | dosyalar | eposta <alıcı> | <konu> | <metin> | "
        "takvim <başlık> | <YYYY-AA-GG SS:DD> | <dakika> | kapat")


def norm_mac(text):
    h = "".join(c for c in (text or "").lower() if c in "0123456789abcdef")
    return ":".join(h[i:i + 2] for i in range(0, 12, 2)) if len(h) == 12 else ""


def local_mac():
    """Prefer an active physical Ethernet adapter MAC for Wake-on-LAN."""
    if platform.system() == "Windows":
        ps = (
            "Get-NetAdapter -Physical -ErrorAction SilentlyContinue | "
            "Where-Object { $_.MacAddress -and $_.MacAddress -ne '00-00-00-00-00-00' } | "
            "Sort-Object @{Expression={if ($_.Name -match 'Ethernet|LAN' -or $_.InterfaceDescription -match 'Ethernet|Gigabit') {0} else {1}}}, "
            "@{Expression={if ($_.Status -eq 'Up') {0} else {1}}} | "
            "Select-Object -First 1 -ExpandProperty MacAddress"
        )
        try:
            result = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                                    capture_output=True, text=True, timeout=8)
            value = norm_mac((result.stdout or "").strip().splitlines()[0])
            if value:
                return value
        except Exception:
            pass
    import uuid
    h = "%012x" % uuid.getnode()
    return ":".join(h[i:i + 2] for i in range(0, 12, 2))


def wol_broadcast_addresses():
    """Return global and interface-specific IPv4 broadcast addresses where available."""
    import ipaddress
    found = {"255.255.255.255"}
    if platform.system() == "Windows":
        command = [
            "powershell", "-NoProfile", "-NonInteractive", "-Command",
            "Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | "
            "Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.IPAddress -notlike '169.254*' } | "
            "Select-Object IPAddress,PrefixLength | ConvertTo-Json -Compress"
        ]
        try:
            result = subprocess.run(command, capture_output=True, text=True, timeout=8)
            rows = json.loads((result.stdout or "[]").strip() or "[]")
            if isinstance(rows, dict):
                rows = [rows]
            for row in rows:
                try:
                    network = ipaddress.ip_interface("%s/%s" % (row["IPAddress"], row["PrefixLength"])).network
                    if network.prefixlen <= 30:
                        found.add(str(network.broadcast_address))
                except (KeyError, ValueError, TypeError):
                    continue
        except Exception:
            pass
    return sorted(found)


def send_wol(mac):
    """Send a WOL magic packet to global and detected local subnet broadcasts."""
    import socket
    normalized = norm_mac(mac)
    if not normalized:
        raise ValueError("Geçersiz MAC adresi.")
    raw = bytes.fromhex(normalized.replace(":", ""))
    packet = b"\xff" * 6 + raw * 16
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sent = []
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        for address in wol_broadcast_addresses():
            for port in (9, 7):
                sock.sendto(packet, (address, port))
                sent.append("%s:%s" % (address, port))
    finally:
        sock.close()
    return "Wake-on-LAN paketi gönderildi: %s · hedef yayınları: %s. Bu, paketin hedefe ulaştığını kanıtlamaz; router/BIOS/NIC desteği gerekir." % (normalized, ", ".join(sent))


def wol_status():
    """Read-only Windows Wake-on-LAN diagnostics."""
    if platform.system() != "Windows":
        return "Ayrıntılı Wake-on-LAN teşhisi şu anda Windows'ta kullanılabilir."
    checks = (
        ("Uyandırılabilir aygıtlar", ["powercfg", "/devicequery", "wake_from_any"]),
        ("Uyandırmaya programlanabilir aygıtlar", ["powercfg", "/devicequery", "wake_programmable"]),
        ("Şu anda uyandırmaya yetkili aygıtlar", ["powercfg", "/devicequery", "wake_armed"]),
        ("Son uyandırma kaynağı", ["powercfg", "/lastwake"]),
        ("Güç durumları", ["powercfg", "/a"]),
        ("Ağ bağdaştırıcıları ve MAC adresleri", ["getmac", "/v", "/fo", "list"]),
    )
    out = ["Wake-on-LAN teşhisi (yalnızca okuma):"]
    for label, command in checks:
        try:
            result = subprocess.run(command, capture_output=True, text=True, timeout=10)
            body = (result.stdout or result.stderr or "").strip()
            out.append("\n" + label + ":\n" + (body[:1800] if body else "(çıktı yok; kod %s)" % result.returncode))
        except Exception as exc:
            out.append("\n" + label + ": alınamadı (" + str(exc)[:100] + ")")
    ps = (
        "Get-NetAdapter -Physical -ErrorAction SilentlyContinue | "
        "Select-Object Name,Status,MacAddress,LinkSpeed | ConvertTo-Json -Compress; "
        "Get-NetAdapterPowerManagement -Name * -ErrorAction SilentlyContinue | "
        "Select-Object Name,WakeOnMagicPacket,WakeOnPattern | ConvertTo-Json -Compress"
    )
    try:
        result = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                                capture_output=True, text=True, timeout=10)
        body = (result.stdout or result.stderr or "").strip()
        out.append("\nFiziksel ağ bağdaştırıcıları ve güç yönetimi:\n" + (body[:3000] or "(PowerShell ağ cmdlet'i kullanılamıyor)"))
    except Exception as exc:
        out.append("\nFiziksel ağ bağdaştırıcıları: alınamadı (" + str(exc)[:100] + ")")
    out.append("\nYerel yayın adresleri: " + ", ".join(wol_broadcast_addresses()))
    out.append("\nNot: S5/tam kapalı durumdan açma; BIOS/UEFI, NIC, ErP/Deep Sleep ve anakart desteğine bağlıdır. Wi-Fi WOL masaüstlerinde çoğunlukla desteklenmez.")
    return "\n".join(out)


def wol_prepare():
    """Enable Windows wake permission on devices Windows marks as programmable."""
    if platform.system() != "Windows":
        return "Otomatik WOL hazırlığı Windows'ta desteklenir. BIOS/UEFI ayarı yine elle kontrol edilmelidir."
    try:
        result = subprocess.run(["powercfg", "/devicequery", "wake_programmable"],
                                capture_output=True, text=True, timeout=10)
        names = [line.strip() for line in (result.stdout or "").splitlines()
                 if line.strip() and "none" not in line.strip().lower() and "yok" not in line.strip().lower()]
    except Exception as exc:
        return "Uyandırılabilir aygıtlar okunamadı: " + str(exc)[:160]
    if not names:
        return "Windows şu anda WOL için programlanabilir ağ aygıtı bildirmiyor. NIC sürücüsü/BIOS/UEFI ayarlarını kontrol et."
    changed, failed = [], []
    for name in names[:20]:
        try:
            r = subprocess.run(["powercfg", "/deviceenablewake", name],
                               capture_output=True, text=True, timeout=10)
            if r.returncode == 0:
                changed.append(name)
            else:
                failed.append(name + ": " + (r.stderr or r.stdout or "yetki/sürücü hatası").strip()[:120])
        except Exception as exc:
            failed.append(name + ": " + str(exc)[:120])
    summary = ["Windows WOL izin hazırlığı:"]
    summary.append("Etkinleştirilen: " + (", ".join(changed) if changed else "yok"))
    if failed:
        summary.append("Başarısız: " + " | ".join(failed))
        summary.append("Ajanı yönetici olarak çalıştırıp tekrar dene; UAC onayını kendin ver.")
    summary.append("Bu işlem BIOS/UEFI veya router ayarını değiştirmez. Sonucu wol-durum ile kontrol et.")
    return "\n".join(summary)


OLLAMA_MODELS = ("llama3.2:3b", "qwen2.5:3b", "gemma2:2b", "phi3:mini")


def ollama_setup(arg):
    """Ollama'yı resmi kaynaktan kurar / izinli bir modeli indirir. Her adım PC'de onay ister."""
    import shutil
    parts = arg.split()
    sub = parts[0].lower() if parts else "kur"
    exe = shutil.which("ollama")
    if sub in ("kur", "install"):
        if exe:
            return "Ollama zaten kurulu: " + exe
        sysname = platform.system()
        if sysname == "Windows" and shutil.which("winget"):
            cmd = ["winget", "install", "-e", "--id", "Ollama.Ollama", "--accept-package-agreements", "--accept-source-agreements"]
        elif sysname == "Darwin" and shutil.which("brew"):
            cmd = ["brew", "install", "ollama"]
        else:
            return "Otomatik kurulum bu sistemde yok. https://ollama.com/download adresinden kur (resmi yükleyici)."
        if ask_choice("Ollama (yerel yapay zekâ) resmi paket yöneticisiyle kurulacak:\n   " + " ".join(cmd)) != "e":
            return "Kullanıcı kurulumu reddetti."
        try:
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
        except Exception as exc:
            return "Kurulum başlatılamadı: %s" % exc
        return "Ollama kurulumu bitti (kod %s). Sonra: ollama model llama3.2:3b" % r.returncode
    if sub in ("model", "indir", "pull"):
        name = parts[1] if len(parts) > 1 else OLLAMA_MODELS[0]
        if name not in OLLAMA_MODELS:
            return "İzinli modeller: " + ", ".join(OLLAMA_MODELS)
        if not exe:
            return "Önce Ollama kur: ollama kur"
        if ask_choice("Ollama modeli indirilecek (birkaç GB olabilir): " + name) != "e":
            return "Kullanıcı indirmeyi reddetti."
        try:
            r = subprocess.run([exe, "pull", name], capture_output=True, text=True, timeout=3600)
        except Exception as exc:
            return "İndirme başarısız: %s" % exc
        return "Model indirildi: %s (kod %s). JARVIS artık çevrimdışı çalışabilir." % (name, r.returncode)
    return "Kullanım: ollama kur | ollama model <%s>" % "|".join(OLLAMA_MODELS)


def start_program(name):
    """Kurulu bir programı adıyla başlatır (yol/argüman kabul etmez; her seferinde PC'de onay ister)."""
    import shutil
    name = (name or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9ÇĞİÖŞÜçğıöşü ._+-]{1,60}", name):
        return "Geçersiz program adı."
    sysname = platform.system()
    if sysname == "Windows":
        cmd = ["cmd", "/c", "start", "", name]
    elif sysname == "Darwin":
        cmd = ["open", "-a", name]
    else:
        exe = shutil.which(name.lower().replace(" ", "-")) or shutil.which(name)
        if not exe:
            return "Bu programı Linux'ta bulamadım: " + name
        cmd = [exe]
    subprocess.Popen(cmd)
    return "Başlatıldı: " + name


def open_home_file(rel):
    """Kullanıcı klasörünün (~) içindeki bir dosyayı/klasörü varsayılan uygulamayla açar; dışına çıkamaz."""
    base = os.path.realpath(os.path.expanduser("~"))
    path = os.path.realpath(os.path.join(base, (rel or "").strip().lstrip("/\\")))
    if not (path == base or path.startswith(base + os.sep)) or not os.path.exists(path):
        return "Dosya ana klasörde bulunamadı."
    if platform.system() == "Windows":
        os.startfile(path)  # noqa
    else:
        subprocess.Popen(["open" if platform.system() == "Darwin" else "xdg-open", path])
    return "Açıldı: " + os.path.relpath(path, base)


def run_command(text):
    """(yanıt, ajanı_durdur) döner. Onay gerektiren eylemler burada sorulur."""
    parts = text.strip().split(None, 1)
    if not parts:
        return "Boş komut.", False
    cmd, arg = parts[0].lower(), (parts[1].strip() if len(parts) > 1 else "")
    if cmd == "ping":
        return "pong · " + platform.node(), False
    if cmd == "uygulama" and arg.lower() in ("aç", "ac", "başlat", "baslat", "panel"):
        if STATE.get("ui_mode"):
            return "AETHRION masaüstü uygulaması zaten açık.", False
        try:
            command = [sys.executable, "--uygulama"] if getattr(sys, "frozen", False) else [sys.executable, os.path.abspath(__file__), "--uygulama"]
            kwargs = {"cwd": os.path.dirname(os.path.abspath(__file__))}
            if os.name == "nt":
                kwargs["creationflags"] = getattr(subprocess, "DETACHED_PROCESS", 0x00000008) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0x00000200)
            else:
                kwargs["start_new_session"] = True
            subprocess.Popen(command, **kwargs)
            STATE["quit"] = True  # tek cihazda aynı bulut kuyruğunu iki ajan tüketmesin
            return "AETHRION masaüstü uygulaması açılıyor; arka plan kumandası devrediliyor.", False
        except Exception as exc:
            return "Masaüstü uygulaması açılamadı: " + str(exc)[:160], False
    if cmd in ("telefon", "kumanda") and arg.lower() in ("aç", "ac", "uygulamayı aç", "uygulamasını aç", "başlat", "baslat", ""):
        try:
            webbrowser.open("https://aethrion.dev/kumanda.html")
            return "AETHRION telefon kumandası tarayıcıda açılıyor.", False
        except Exception as exc:
            return "Telefon kumandası açılamadı: " + str(exc)[:160], False
    if cmd in ("yardim", "yardım", "help"):
        return HELP, False
    if cmd == "ollama":
        return ollama_setup(arg), False
    if cmd in ("wol-durum", "wol-durumu", "uyandirma-durumu"):
        return wol_status(), False
    if cmd in ("wol-hazirla", "wol-hazirlik"):
        if ask_choice("Windows'un programlanabilir ağ bağdaştırıcılarında uyandırma izni etkinleştirilecek. Yönetici yetkisi gerekebilir. Devam edilsin?") != "e":
            return "WOL hazırlığı iptal edildi.", False
        return wol_prepare(), False
    if cmd == "mac":
        return "Bu bilgisayarın MAC adresi (uyandırma için not al): " + local_mac(), False
    if cmd in ("uzak-kontrol-hazirla", "uzak-kontrol-hazırla"):
        if ask_choice("Bu bilgisayar için uzaktan AETHRION kontrolü hazırlanacak. Ekran görüntüleri görev sırasında seçili AI sağlayıcısına gönderilebilir. Fare/klavye ve izinli uygulama işlemleri uzaktan onay beklemeden çalışabilir; terminal ve güç işlemleri yine ayrı onay ister. Devam edilsin mi?") != "e":
            return "Uzaktan kontrol hazırlığı iptal edildi.", False
        cfg = load_config(); grants = set(cfg.get("always_allow", [])); grants.update(REMOTE_CONTROL_SCOPES)
        cfg["always_allow"] = sorted(grants); save_config(cfg)
        return "Uzaktan kontrol hazır. İzinli ekran/fare/klavye görevleri eşleştirilmiş telefon üzerinden onay beklemeden yürütülebilir. Kapatmak için uzak-kontrol-kapat yaz.", False
    if cmd in ("uzak-kontrol-kapat", "uzak-kontrolü-kapat"):
        cfg = load_config(); grants = set(cfg.get("always_allow", []))
        cfg["always_allow"] = sorted(x for x in grants if x not in REMOTE_CONTROL_SCOPES and not x.startswith("remote:uyandir:"))
        save_config(cfg)
        return "Uzaktan kontrol kalıcı izinleri ve uzaktan WOL hedef izinleri kaldırıldı.", False
    if cmd in ("wol-izin", "wol-izin-ekle"):
        mac = norm_mac(arg)
        if not mac:
            return "Kullanım: wol-izin AA:BB:CC:DD:EE:FF — A seçeneği bu hedefe kalıcı uyandırma izni verir.", False
        scope = "remote:uyandir:" + mac
        choice = ask_choice("Bu röle bilgisayarın aynı yerel ağdaki şu MAC adresini uzaktan uyandırmasına kalıcı izin verilsin mi?\\n   " + mac, scope=scope)
        if choice not in ("e", "a"):
            return "WOL hedef izni verilmedi.", False
        return ("Bu MAC için kalıcı uzaktan WOL izni kaydedildi: " if choice == "a" else "Bu seferlik WOL izni verildi: ") + mac, False
    if cmd in ("wol-izin-kaldir", "wol-izin-sil"):
        mac = norm_mac(arg)
        if not mac:
            return "Kullanım: wol-izin-kaldir AA:BB:CC:DD:EE:FF", False
        revoke_always("remote:uyandir:" + mac)
        return "Kalıcı WOL izni kaldırıldı: " + mac, False
    if cmd in ("uyandir", "uyandır", "wake"):
        mac = norm_mac(arg)
        if not mac:
            return "Kullanım: uyandir AA:BB:CC:DD:EE:FF (kapalı bilgisayarın MAC adresi; aynı yerel ağda olmalı).", False
        scope = "remote:uyandir:" + mac
        if ask_choice("Ağdaki kapalı bilgisayara Wake-on-LAN sinyali gönderilecek:\\n   " + mac, scope=scope) not in ("e", "a"):
            return "Kullanıcı uyandırmayı reddetti. İlk kullanımda bu MAC için kalıcı izin vermek üzere A seçilebilir.", False
        return send_wol(mac), False
    if cmd == "bilgi":
        return "%s %s · Python %s · ana klasör %s · MAC: %s" % (platform.system(), platform.release(), platform.python_version(), HOME, local_mac()), False
    if cmd == "kapat":
        return "Ajan kapatılıyor.", True
    if cmd in ("guc", "güç", "power"):
        if not power_enabled() and not ask("Siteden güç komutu: «%s». Çalıştırılsın mı?" % arg[:60]):
            return "Kullanıcı onaylamadı; hiçbir şey yapılmadı.", False
        return power_action(arg), False
    # Kullanıcının kalıcı izni komut türüne göre saklanır; terminal/güç/kurulum
    # gibi yüksek etkili komutlar bu listede değildir ve her seferinde sorulur.
    remote_grantable = ("ac", "uygulama", "ekran", "baslat", "dosya", "yaz", "tus", "tikla", "eposta", "takvim", "dosyalar", "medya", "sistem")
    scope = "remote:" + cmd if cmd in remote_grantable else None
    if not (cmd in QUICK_CMDS and quick_enabled()) and ask_choice("Siteden komut: «%s». Çalıştırılsın mı?" % text[:200], scope=scope) not in ("e", "a"):
        return "Kullanıcı onaylamadı; hiçbir şey yapılmadı.", False
    try:
        if cmd == "ac":
            webbrowser.open(safe_url(arg)); return "Açıldı: " + arg, False
        if cmd == "uygulama":
            spec = APP_ALLOW.get(arg.lower())
            if not spec or platform.system() not in spec:
                return "İzinli uygulamalar: " + ", ".join(APP_ALLOW), False
            cmdline = spec[platform.system()]
            if cmdline and isinstance(cmdline[0], list):  # Linux: kurulu olan ilk uygulamayı seç (Pardus/GNOME/XFCE/KDE/MATE)
                import shutil
                cmdline = next((c for c in cmdline if shutil.which(c[0])), None)
                if not cmdline:
                    return "Bu Linux'ta uygun uygulama bulunamadı (hesap makinesi/metin düzenleyici kur).", False
            subprocess.Popen(cmdline); return "Açıldı: " + arg, False
        if cmd == "medya":
            return media_action(arg), False
        if cmd == "sistem":
            return "SISTEM " + json.dumps(system_stats(), ensure_ascii=False), False
        if cmd == "baslat":
            return start_program(arg), False
        if cmd == "dosya":
            return open_home_file(arg), False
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



# ======================================================================== v2: cihaz bağlama + ajan görevleri
CONFIG_FILE = os.path.join(HOME, "desk.json")
LABEL_PREFIX = "Masaüstü"
HISTORY_FILE = os.path.join(HOME, "ajan-gecmisi.jsonl")
MAX_STEPS = 25
SHOT_MAX_W = 1024   # küçük görüntü = daha hızlı analiz (büyük kareler sağlayıcılarda zaman aşımına yol açıyordu)
DANGEROUS = re.compile(
    r"(rm\s+-[a-z]*r[a-z]*f?\s+(/|~|\*)|rm\s+-rf|mkfs|dd\s+if=|:\(\)\s*\{|format\s+[a-z]:|del\s+/[sqf]|rd\s+/s|rmdir\s+/s|shutdown|reboot|poweroff|halt\b|"
    r"reg\s+(delete|add)|diskpart|bcdedit|cipher\s+/w|net\s+user|chmod\s+-R\s+777\s+/|curl[^|]*\|\s*(ba)?sh|wget[^|]*\|\s*(ba)?sh|powershell[^|]*-enc|Invoke-Expression|iex\b)", re.I)
POINTER_ACTIONS = ("click", "double_click", "right_click", "triple_click", "middle_click", "move", "drag")
ACTIONS = {"click", "double_click", "right_click", "triple_click", "middle_click", "move", "drag", "type", "key", "scroll", "hscroll", "open_url", "run", "wait", "done", "ask_user"}
STATE = {"asking": False, "text": "başlıyor", "working": False, "paused": False, "stop": False, "quit": False, "ui_mode": False}
PENDING = collections.deque()


def parse_code(raw):
    """Kullanıcının yazdığı veya QR'dan okunan metinden 8 haneli bağlama kodunu çıkarır (yoksa '')."""
    t = str(raw or "").strip().upper()
    m = re.search(r"[?&]DESK=([A-Z0-9-]{8,9})", t)
    if m:
        t = m.group(1)
    t = re.sub(r"[^A-Z0-9]", "", t)
    return t if len(t) == 8 else ""


def is_dangerous(cmd):
    return bool(DANGEROUS.search(str(cmd or "")))


def scale_point(x, y, sent_w, sent_h, real_w, real_h):
    """Gönderilen (küçültülmüş) görüntüdeki koordinatı gerçek ekran koordinatına çevirir; ekran dışına taşırmaz."""
    rx = int(round(float(x) * real_w / max(1, sent_w))); ry = int(round(float(y) * real_h / max(1, sent_h)))
    return max(0, min(real_w - 1, rx)), max(0, min(real_h - 1, ry))


def valid_action(a):
    """Sunucudan gelen eylemi istemcide yeniden doğrular. Geçersizse RuntimeError."""
    if not isinstance(a, dict) or a.get("type") not in ACTIONS:
        raise RuntimeError("Geçersiz eylem.")
    t = a["type"]
    if t == "key":
        combo = "+".join(k.strip() for k in str(a.get("keys", "")).lower().split("+") if k.strip())
        if combo not in SAFE_HOTKEYS:
            raise RuntimeError("Bu tuş kombinasyonuna izin verilmiyor: " + combo)
    if t in POINTER_ACTIONS:
        for k in (("x", "y", "x2", "y2") if t == "drag" else ("x", "y")):
            try:
                float(a.get(k))
            except (TypeError, ValueError):
                raise RuntimeError("Eylem koordinatı eksik: " + t)
    if t == "open_url":
        safe_url(str(a.get("url", "")))
    if t == "run" and (not str(a.get("command", "")).strip() or is_dangerous(a.get("command"))):
        raise RuntimeError("Bu komut güvenlik nedeniyle çalıştırılmaz.")
    return a


def save_config(data):
    os.makedirs(HOME, exist_ok=True)
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f)
    try:
        os.chmod(CONFIG_FILE, 0o600)
    except OSError:
        pass


def load_config():
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) and re.match(r"^ad_[0-9a-f]{48}$", str(d.get("token", ""))) else {}
    except (OSError, ValueError):
        return {}


def clear_config():
    try:
        os.remove(CONFIG_FILE)
    except OSError:
        pass


def plat():
    return {"Windows": "Windows", "Darwin": "Mac", "Linux": "Linux"}.get(platform.system(), "Linux")


def show_qr(text):
    try:
        import qrcode
        q = qrcode.QRCode(border=1); q.add_data(text); q.make(fit=True)
        q.print_ascii(invert=True)
        return True
    except Exception:
        return False


def link_with_code():
    """Kod + QR göster; kullanıcı siteden/telefondan onaylayınca cihaz jetonunu döndürür."""
    label = (LABEL_PREFIX + " · " + platform.node())[:40]
    while True:
        r = call("aethrionDeskLinkStart", {"label": label, "platform": plat()})
        print("\n" + "=" * 46)
        print("  BAĞLANTI KODU:  " + r["code"])
        print("=" * 46)
        print("1) Telefonunda veya bilgisayarında aethrion.dev'e hesabınla gir.")
        print("2) Masaüstü → «Kodu gir» alanına bu kodu yaz  —  veya  «QR oku» ile aşağıdaki QR'ı okut.")
        if not show_qr(r["url"]):
            print("   (QR göstermek için: pip install qrcode — kod ile bağlanabilirsin)")
        print("   Adres: " + r["url"] + "\n   Kod 10 dakika geçerli. Bekleniyor…  (Çıkmak için Ctrl+C)")
        end = time.time() + r.get("expiresIn", 600)
        while time.time() < end:
            time.sleep(2)
            try:
                p = call("aethrionDeskLinkPoll", {"code": r["rawCode"], "secret": r["secret"]})
            except RuntimeError as e:
                print("⚠️ " + str(e)); time.sleep(3); continue
            if p.get("status") == "approved":
                return p["token"], p.get("name", "")
            if p.get("status") == "expired":
                break
        print("Kodun süresi doldu; yeni kod üretiliyor…")


APP_NAMES = {"Windows": "AETHRION-Masaustu-Uygulamasi-Windows.exe", "Mac": "AETHRION-Masaustu-Uygulamasi-Mac", "Linux": "AETHRION-Masaustu-Uygulamasi-Linux"}


def app_path():
    return os.path.join(HOME, "uygulama", APP_NAMES[plat()])


def download_app(token, progress=print):
    """Masaüstü uygulamasını sunucunun verdiği kısa ömürlü bağlantıdan indirir (depo özel kalır). Yolunu döner."""
    r = call("aethrionDesktopDownload", {"token": token, "platform": plat(), "kind": "app"})
    dest = app_path(); os.makedirs(os.path.dirname(dest), exist_ok=True); tmp = dest + ".indiriliyor"
    if not str(r.get("url", "")).startswith("https://"):
        raise RuntimeError("İndirme bağlantısı alınamadı.")
    req = urllib.request.Request(r["url"], headers={"User-Agent": "AETHRION-Agent"})
    try:
        with urllib.request.urlopen(req, timeout=90) as resp, open(tmp, "wb") as f:
            total = int(resp.headers.get("Content-Length") or r.get("size") or 0); got = 0; last = -1
            while True:
                b = resp.read(262144)
                if not b:
                    break
                f.write(b); got += len(b)
                if total and got * 100 // total != last and got * 100 // total % 10 == 0:
                    last = got * 100 // total; progress("  indiriliyor… %%%d" % last)
        if os.path.getsize(tmp) < 100000:
            raise RuntimeError("İndirilen dosya geçersiz veya eksik.")
    except Exception as e:
        try:
            if os.path.exists(tmp):
                os.remove(tmp)
        except OSError:
            pass
        if isinstance(e, RuntimeError):
            raise
        raise RuntimeError("Masaüstü uygulaması indirilemedi: %s" % str(e)[:160])
    os.replace(tmp, dest)
    if os.name != "nt":
        os.chmod(dest, 0o755)
    return dest


def launch_app(path):
    kw = {"close_fds": True}
    if os.name == "nt":
        kw["creationflags"] = 0x00000008 | 0x00000200  # DETACHED_PROCESS | NEW_PROCESS_GROUP
    else:
        kw["start_new_session"] = True
    subprocess.Popen([path], **kw)


def explain_launch_error(e):
    if getattr(e, "winerror", None) == 4551 or "4551" in str(e):
        return ("Windows (Akıllı Uygulama Denetimi) imzasız uygulamayı engelledi. "
                "Çözüm: Windows Güvenliği → Uygulama ve tarayıcı denetimi → Akıllı Uygulama Denetimi'ni kapat "
                "ya da uygulamayı kod imzasıyla yayınla.")
    return str(e)[:200]


def _app_script():
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "aethrion_app.py")


def can_self_launch():
    return bool(getattr(sys, "frozen", False)) or os.path.exists(_app_script())


def launch_self_app():
    """Aynı (zaten çalışan) programı --uygulama ile açar: ayrı imzasız exe gerekmez."""
    cmd = [sys.executable, "--uygulama"] if getattr(sys, "frozen", False) else [sys.executable, _app_script()]
    if os.name == "nt":
        subprocess.Popen(cmd, creationflags=0x00000008 | 0x00000200, close_fds=True)
    else:
        subprocess.Popen(cmd, start_new_session=True, close_fds=True)


def offer_app(token):
    """Girişten sonra: uygulamayı indirip açmayı önerir. True = uygulama açıldı (bu konsol kapanabilir)."""
    if getattr(sys, "frozen", False) and "Uygulamasi" in os.path.basename(sys.executable):
        return False
    if can_self_launch():
        if input("\nMasaüstü uygulamasını açmak ister misin? (E/H): ").strip().lower()[:1] not in ("e", "y"):
            return False
        try:
            launch_self_app()
            print("✅ Uygulama açıldı. Bu pencereyi kapatabilirsin; komutları artık uygulamadan verirsin.")
            return True
        except Exception as e:
            print("⚠️ Uygulama açılamadı: " + explain_launch_error(e))
            return False
    path = app_path()
    have = os.path.exists(path)
    q = "Masaüstü uygulamasını %s ve açmak ister misin?" % ("aç" if have else "indir")
    if input("\n" + q + " (E/H): ").strip().lower()[:1] not in ("e", "y"):
        return False
    try:
        if not have:
            print("İndirme başlıyor…"); path = download_app(token)
        launch_app(path)
        print("✅ Uygulama açıldı. Bu pencereyi kapatabilirsin; komutları artık uygulamadan verirsin.")
        return True
    except Exception as e:
        print("⚠️ Uygulama " + ("açılamadı: " if os.path.exists(path) else "indirilemedi: ") + explain_launch_error(e))
        print("Sitede giriş yapıp «AETHRION Masaüstü» panelinden indirebilirsin. Ajan şimdilik bu pencerede çalışmaya devam edecek.")
        return False


def link_with_password():
    token = login()
    r = call("aethrionDeskRegister", {"label": (LABEL_PREFIX + " · " + platform.node())[:40], "platform": plat()}, token)
    return r["token"], r.get("name", "")


def connect():
    """Kayıtlı cihaz oturumunu kullanır; yoksa kod/QR veya e-posta ile bağlar."""
    cfg = load_config()
    if cfg:
        return cfg["token"], cfg.get("name", "")
    print("Bu bilgisayar henüz hesabına bağlı değil.")
    print("  1) Kod / QR ile bağlan (önerilen)\n  2) E-posta ve şifre ile giriş")
    ch = (input("Seçimin [1]: ").strip() or "1")
    token, name = link_with_password() if ch == "2" else link_with_code()
    save_config({"token": token, "name": name})
    print("✅ Bağlandı" + ((" · " + name) if name else "") + ".")
    return token, name


class Reporter(object):
    """Olayları siteye toplu gönderir (canlı akış). Ağ hatası ajanı durdurmaz."""
    def __init__(self, token):
        self.token = token; self.buf = []; self.lock = threading.Lock()

    def add(self, typ, text, task=""):
        with self.lock:
            self.buf.append({"type": typ, "text": str(text)[:1500], "task": str(task)[:40]})

    def flush(self):
        with self.lock:
            items, self.buf = self.buf[:12], self.buf[12:]
        if not items:
            return
        try:
            call("aethrionDeskReport", {"token": self.token, "events": items})
        except RuntimeError as e:
            if "OTURUM_KAPALI" in str(e):
                raise
            with self.lock:
                self.buf = items + self.buf


def log_history(goal, outcome, steps):
    try:
        os.makedirs(HOME, exist_ok=True)
        with open(HISTORY_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps({"t": datetime.datetime.now().isoformat(timespec="seconds"), "goal": goal[:300], "outcome": outcome[:300], "steps": steps}, ensure_ascii=False) + "\n")
    except OSError:
        pass


ASK_HOOK = None  # masaüstü uygulaması kendi izin penceresini buraya takar


ALWAYS_ALLOW_SCOPES = {
    "remote:ac", "remote:uygulama", "remote:ekran", "remote:baslat",
    "remote:dosya", "remote:yaz", "remote:tus", "remote:tikla",
    "remote:eposta", "remote:takvim", "remote:dosyalar",
    "goal:screen_access", "goal:click", "goal:double_click",
    "goal:right_click", "goal:type", "goal:key", "goal:scroll",
    "goal:open_url", "goal:wait", "goal:triple_click", "goal:middle_click",
    "goal:move", "goal:drag", "goal:hscroll",
}
REMOTE_CONTROL_SCOPES = {
    "goal:screen_access", "goal:click", "goal:double_click", "goal:right_click",
    "goal:type", "goal:key", "goal:scroll", "goal:open_url", "goal:wait",
    "goal:triple_click", "goal:middle_click", "goal:move", "goal:drag", "goal:hscroll",
    "remote:ac", "remote:uygulama", "remote:ekran", "remote:baslat",
    "remote:dosya", "remote:yaz", "remote:tus", "remote:tikla",
}


def valid_persistent_scope(scope):
    return bool(scope and (scope in ALWAYS_ALLOW_SCOPES or
        re.match(r"^remote:uyandir:[0-9a-f]{2}(?::[0-9a-f]{2}){5}$", str(scope))))


def allowed_always(scope):
    return bool(valid_persistent_scope(scope) and scope in load_config().get("always_allow", []))


def revoke_always(scope):
    cfg = load_config()
    cfg["always_allow"] = [x for x in cfg.get("always_allow", []) if x != scope]
    save_config(cfg)


def revoke_all_always():
    cfg = load_config()
    cfg["always_allow"] = []
    save_config(cfg)


def ask_choice(question, allow_all=False, scope=None):
    if scope and valid_persistent_scope(scope) and allowed_always(scope):
        return "e"
    if scope and not valid_persistent_scope(scope):
        scope = None
    STATE["asking"] = True
    try:
        return _ask_choice(question, allow_all, scope)
    finally:
        STATE["asking"] = False


def _fold(t):
    t = unicodedata.normalize("NFKD", str(t or "").lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return t.translate(str.maketrans({"ı": "i", "ğ": "g", "ü": "u", "ş": "s", "ö": "o", "ç": "c"})).strip(" .!")


YES_WORDS = {"evet", "e", "yes", "y", "tamam", "onay", "onayla", "olur", "ok"}
NO_WORDS = {"hayir", "h", "no", "n", "iptal", "reddet", "dur", "yok"}
ALL_WORDS = {"hepsi", "tumu", "t", "hepsine evet", "hepsine onay"}
REMOTE_APPROVE_TIMEOUT = 120


def remote_approve(question, token, rep, allow_all=False):
    """Telefondan onay: soru telefona düşer; «evet/hayır» cevabı bulut üzerinden beklenir. Kabuk komutları burada ONAYLANMAZ."""
    if "KOMUT" in str(question).upper():
        rep.add("err", "Terminal/kabuk komutları güvenlik için yalnızca bilgisayarda onaylanır; adım reddedildi.", ""); rep.flush()
        return "h"
    rep.add("ask", "ONAY GEREKİYOR: " + str(question)[:700] + " — «evet» veya «hayır» yaz" + (" («hepsi» = bu görevde tümüne evet)" if allow_all else "") + ".", ""); rep.flush()
    end = time.time() + REMOTE_APPROVE_TIMEOUT
    STATE["text"] = "telefondan onay bekliyor"
    while time.time() < end and not STATE["quit"]:
        if STATE["stop"]:
            return "h"
        try:
            r = call("aethrionDeskPull", {"token": token, "state": STATE["text"], "platform": plat()}, timeout=20)
        except RuntimeError as e:
            if "OTURUM_KAPALI" in str(e):
                return "h"
            time.sleep(2); continue
        for c in (r or {}).get("commands", []):
            kind, word = c.get("kind"), _fold(c.get("text"))
            if kind == "stop":
                STATE["stop"] = True; return "h"
            if word in YES_WORDS:
                return "e"
            if word in NO_WORDS:
                return "h"
            if allow_all and word in ALL_WORDS:
                return "t"
            PENDING.append(c)
        time.sleep(1.5)
    rep.add("err", "Onay süresi doldu; adım reddedildi.", ""); rep.flush()
    return "h"


def _ask_choice(question, allow_all=False, scope=None):
    """E/H/T/A: A yalnızca izin listesinde bulunan işlem türü için kalıcı izin saklar."""
    ra = STATE.get("remote_ask")
    if ra:
        return ra(question, allow_all)
    if ASK_HOOK:
        try:
            return ASK_HOOK(question, allow_all, scope)
        except TypeError:
            return ASK_HOOK(question, allow_all)
    opts = "E=evet, H=hayır" + (", T=bu görevde hepsine evet" if allow_all else "")
    if scope:
        opts += ", A=bu işlem türüne her zaman izin ver"
    print("\n❓ " + question)
    sys.stdout.write("İzin ver? (%s): " % opts); sys.stdout.flush()
    end = time.time() + APPROVE_TIMEOUT
    try:
        if os.name == "nt":
            import msvcrt
            while time.time() < end:
                if msvcrt.kbhit():
                    ch = msvcrt.getwch().lower(); print(ch)
                    if ch == "a" and scope:
                        cfg = load_config(); grants = set(cfg.get("always_allow", [])); grants.add(scope)
                        cfg["always_allow"] = sorted(grants); save_config(cfg); return "a"
                    return "t" if (ch == "t" and allow_all) else ("e" if ch in ("e", "y") else "h")
                time.sleep(0.1)
        else:
            import select
            ready, _, _ = select.select([sys.stdin], [], [], APPROVE_TIMEOUT)
            if ready:
                ch = sys.stdin.readline().strip().lower()[:1]
                if ch == "a" and scope:
                    cfg = load_config(); grants = set(cfg.get("always_allow", [])); grants.add(scope)
                    cfg["always_allow"] = sorted(grants); save_config(cfg); return "a"
                return "t" if (ch == "t" and allow_all) else ("e" if ch in ("e", "y") else "h")
    except Exception:
        pass
    print("(zaman aşımı → reddedildi)")
    return "h"


def capture_screen():
    """Ekranı yakalar; (base64_jpeg, gönderilen_w, gönderilen_h, gerçek_w, gerçek_h) döner."""
    g = need_gui()
    img = g.screenshot().convert("RGB")
    real_w, real_h = img.size
    if real_w > SHOT_MAX_W:
        img = img.resize((SHOT_MAX_W, int(real_h * SHOT_MAX_W / real_w)))
    q = 55
    while True:
        buf = io.BytesIO(); img.save(buf, "JPEG", quality=q)
        if buf.tell() < 600000 or q <= 30:
            break
        q -= 10
    return base64.b64encode(buf.getvalue()).decode("ascii"), img.size[0], img.size[1], real_w, real_h


_KEEP_SYMBOLS = set("\u2605\u2606\u2611\u2612\u2713\u2714\u2716\u2022\u2192\u2190\u2191\u2193")  # Segoe UI Symbol'ün bildiği, kutucuk olmayan işaretler


def _emoji_char(c):
    o = ord(c)
    if c in _KEEP_SYMBOLS:
        return False
    return o >= 0x10000 or 0x2600 <= o <= 0x27bf or 0x2b00 <= o <= 0x2bff or o in (0xfe0f, 0x200d)


def is_legacy_windows():
    """Windows 7/8: Tk emoji yazı tipini bilmez, simgeler kutucuk (□) görünür."""
    try:
        return platform.system() == "Windows" and platform.release() in ("7", "8", "8.1", "Vista", "XP")
    except Exception:
        return False


def strip_emoji(text):
    return re.sub(r"\s{2,}", " ", "".join(c for c in str(text) if not _emoji_char(c))).strip()


def patch_tk_text(tk_module, force=False):
    """Eski Windows'ta tüm düğme/etiket/menü metinlerinden emoji'yi ayıklar (kutucuk görünmesin). Başka sistemde dokunmaz."""
    if not (force or is_legacy_windows()):
        return False
    orig = tk_module.Misc._options
    if getattr(orig, "_ae_patched", False):
        return True
    def opts(self, cnf, kw=None):
        res = orig(self, cnf, kw)
        try:
            out = list(res)
            for i in range(0, len(out) - 1, 2):
                if out[i] in ("-text", "-label") and isinstance(out[i + 1], str):
                    out[i + 1] = strip_emoji(out[i + 1])
            return tuple(out)
        except Exception:
            return res
    opts._ae_patched = True
    tk_module.Misc._options = opts
    return True


def capture_frame(width=800, max_bytes=150000):
    """Canlı izleme karesi: küçük JPEG (base64, boyut). Hata olursa RuntimeError."""
    g = need_gui()
    img = g.screenshot().convert("RGB")
    if img.size[0] > width:
        img = img.resize((width, max(1, int(img.size[1] * width / img.size[0]))))
    q = 50
    while True:
        buf = io.BytesIO(); img.save(buf, "JPEG", quality=q)
        if buf.tell() <= max_bytes or q <= 25:
            break
        q -= 8
    return base64.b64encode(buf.getvalue()).decode("ascii"), img.size[0], img.size[1]


class LiveSender(threading.Thread):
    """Telefondan «Canlı ekran» açıldığında (ve PC sahibi izin verdiyse) ekranı küçük kareler halinde buluta bırakır.
    Telefon izlemeyi kapatınca ya da izin kapatılınca durur; kare saklanmaz (bulut yalnızca en son kareyi tutar)."""
    def __init__(self, token, rep, interval=1.2, idle=3.0, sleeper=time.sleep):
        threading.Thread.__init__(self); self.daemon = True
        self.token, self.rep, self.interval, self.idle, self.sleeper = token, rep, interval, idle, sleeper
        self.active = False; self.frames = 0

    def step(self):
        """Tek döngü; bir sonraki bekleme süresini döner."""
        if not live_view_enabled():
            if self.active:
                self.active = False; STATE["live"] = False
            return 5.0
        try:
            r = call("aethrionDeskFrame", {"token": self.token}, timeout=15)
            if not (r or {}).get("live"):
                if self.active:
                    self.active = False; STATE["live"] = False; self.rep.add("state", "Canlı ekran izleme bitti."); print("\n⚪ Canlı ekran izleme bitti.")
                return self.idle
            if not self.active:
                self.active = True; STATE["live"] = True
                self.rep.add("state", "🔴 Ekran telefondan canlı izleniyor."); print("\n🔴 Ekranın telefondan canlı izleniyor (telefondan kapatılınca durur).")
            frame, w, h = capture_frame()
            call("aethrionDeskFrame", {"token": self.token, "frame": frame, "width": w, "height": h}, timeout=15); self.frames += 1
            return self.interval
        except RuntimeError as e:
            if "OTURUM_KAPALI" in str(e):
                STATE["live"] = False; raise
            return self.idle
        except Exception:
            return self.idle

    def run(self):
        while not STATE["quit"]:
            try:
                wait = self.step()
            except RuntimeError:
                return
            self.sleeper(wait)


def start_live_sender(token, rep):
    t = STATE.get("live_thread")
    if t is not None and t.is_alive():
        return t
    t = LiveSender(token, rep); STATE["live_thread"] = t; t.start(); return t


def type_text(g, text):
    text = str(text)[:500]
    if text.isascii():
        g.write(text, interval=0.02); return
    try:  # Türkçe/Unicode karakterler: panoya koyup yapıştır
        import tkinter
        r = tkinter.Tk(); r.withdraw(); r.clipboard_clear(); r.clipboard_append(text); r.update()
        g.hotkey("command" if platform.system() == "Darwin" else "ctrl", "v"); time.sleep(0.2); r.destroy()
    except Exception:
        g.write("".join(c for c in text if c.isascii()), interval=0.02)


def do_action(a, sent_w, sent_h, real_w, real_h):
    """Doğrulanmış eylemi uygular; sonucu kısa metin olarak döner."""
    t = a["type"]
    if t in POINTER_ACTIONS:
        g = need_gui(); x, y = scale_point(a.get("x", 0), a.get("y", 0), sent_w, sent_h, real_w, real_h)
        if t == "drag":
            x2, y2 = scale_point(a.get("x2", 0), a.get("y2", 0), sent_w, sent_h, real_w, real_h)
            g.moveTo(x, y, duration=0.15); g.dragTo(x2, y2, duration=0.5, button="left"); return "sürükle (%d,%d)→(%d,%d)" % (x, y, x2, y2)
        if t == "move":
            g.moveTo(x, y, duration=0.2); return "üzerine gel (%d,%d)" % (x, y)
        getattr(g, {"click": "click", "double_click": "doubleClick", "right_click": "rightClick", "triple_click": "tripleClick", "middle_click": "middleClick"}[t])(x, y); return "%s (%d,%d)" % (t, x, y)
    if t == "type":
        type_text(need_gui(), a.get("text", "")); return "yazıldı (%d karakter)" % len(str(a.get("text", ""))[:500])
    if t == "key":
        combo = "+".join(k.strip() for k in str(a.get("keys", "")).lower().split("+") if k.strip())
        keys = [{"plus": "+", "minus": "-"}.get(k, k) for k in combo.split("+")]
        need_gui().hotkey(*keys); return "tuş: " + combo
    if t == "scroll":
        g = need_gui()
        if a.get("x") is not None and a.get("y") is not None:
            try:
                px, py = scale_point(a.get("x"), a.get("y"), sent_w, sent_h, real_w, real_h); g.moveTo(px, py, duration=0.1)
            except (TypeError, ValueError):
                pass
        g.scroll(int(a.get("dy", 0))); return "kaydırıldı"
    if t == "hscroll":
        need_gui().hscroll(int(a.get("dy", 0))); return "yatay kaydırıldı"
    if t == "open_url":
        webbrowser.open(safe_url(str(a.get("url", "")))); return "açıldı: " + str(a.get("url", ""))[:120]
    if t == "run":
        r = subprocess.run(str(a.get("command", "")), shell=True, capture_output=True, text=True, timeout=60)
        out = ((r.stdout or "") + (r.stderr or "")).strip()
        return "çıkış kodu %d · %s" % (r.returncode, out[:600])
    if t == "wait":
        time.sleep(max(1, min(5, float(a.get("seconds", 1))))); return "bekledi"
    return ""


# ---- Canlı ekran doğrulaması: model ekranı gördükten sonra (onay beklerken, animasyon, açılan pencere, fare oynaması…)
# ekran değiştiyse eski koordinata tıklamak yerine yeniden bakılır.
def _gray(b64, width=320):
    from PIL import Image
    img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("L")
    if img.size[0] > width:
        img = img.resize((width, max(1, int(img.size[1] * width / img.size[0]))))
    return img


def _mean_diff(a, b):
    from PIL import ImageChops
    if a.size != b.size:
        b = b.resize(a.size)
    h = ImageChops.difference(a, b).histogram()
    tot = sum(h) or 1
    return sum(i * c for i, c in enumerate(h)) / float(tot)


def screen_changed(old_b64, new_b64, a=None, sent_w=0, sent_h=0, region_thr=9.0, global_thr=30.0):
    """True: eylemi uygulamak güvenli değil (hedef bölge ya da ekran belirgin değişti). Hesaplanamazsa False (eski davranış)."""
    try:
        if old_b64 == new_b64:
            return False
        o, n = _gray(old_b64), _gray(new_b64)
        if a and a.get("type") in POINTER_ACTIONS and sent_w and sent_h:
            def box(x, y):
                cx, cy = float(x) * o.size[0] / sent_w, float(y) * o.size[1] / sent_h; r = 48
                return (int(max(0, cx - r)), int(max(0, cy - r)), int(min(o.size[0], cx + r)), int(min(o.size[1], cy + r)))
            pts = [(a.get("x", 0), a.get("y", 0))] + ([(a.get("x2", 0), a.get("y2", 0))] if a.get("type") == "drag" else [])
            for px, py in pts:
                bx = box(px, py)
                if _mean_diff(o.crop(bx), n.crop(bx)) > region_thr:
                    return True
            return False
        return _mean_diff(o, n) > global_thr
    except Exception:
        return False


def describe(a):
    t = a.get("type")
    if t == "drag": return "sürükle (%s,%s) → (%s,%s)" % (a.get("x"), a.get("y"), a.get("x2"), a.get("y2"))
    if t == "move": return "üzerine gel → (%s,%s)" % (a.get("x"), a.get("y"))
    if t in ("click", "double_click", "right_click", "triple_click", "middle_click"): return "%s → (%s,%s)" % (t, a.get("x"), a.get("y"))
    if t == "hscroll": return "yatay kaydır: " + str(a.get("dy", 0))
    if t == "type": return "şunu yaz: «%s»" % str(a.get("text", ""))[:80]
    if t == "key": return "tuş: " + str(a.get("keys", ""))
    if t == "scroll": return "kaydır: " + str(a.get("dy", 0))
    if t == "open_url": return "adresi aç: " + str(a.get("url", ""))[:100]
    if t == "run": return "KOMUT ÇALIŞTIR: " + str(a.get("command", ""))[:200]
    return t


def run_goal(goal, token, rep, task_id):
    """Ekranı görerek çalışan ajan döngüsü. Her adım yerelde onaylanır; 'T' ile bu görevin kalanı için topluca onay verilebilir."""
    rep.add("task", "Görev başladı: " + goal, task_id)
    simple = re.sub(r"\s+", " ", str(goal or "").strip().lower())
    simple = simple.translate(str.maketrans({"ı":"i", "ğ":"g", "ü":"u", "ş":"s", "ö":"o", "ç":"c"}))
    if simple in ("merhaba", "selam", "hello", "hey", "iyi gunler", "gunaydin"):
        reply = "Merhaba! AETHRION hazır. Bir komut veya görev verebilirsin."
        rep.add("task", "Basit komut: ekran analizi gerekmiyor.", task_id)
        rep.add("ok", reply, task_id); log_history(goal, "basit selamlama", 0); return reply
    if simple in ("youtube ac", "youtube'u ac", "youtubeyi ac", "youtube sitesini ac"):
        reply, _ = run_command("ac https://www.youtube.com")
        rep.add("task", "Basit site açma komutu: ekran analizi atlandı.", task_id)
        rep.add("ok" if reply.startswith("Açıldı") else "err", reply, task_id)
        log_history(goal, reply, 0); return reply
    if simple in ("uygulama ac", "masaustu uygulamasini ac", "masaustu panelini ac"):
        reply, _ = run_command("uygulama aç")
        rep.add("ok" if "açılıyor" in reply else "err", reply, task_id); log_history(goal, reply, 0); return reply
    if simple in ("telefon uygulamasini ac", "telefonu ac", "kumandayi ac", "telefon kumandasini ac"):
        reply, _ = run_command("telefon aç")
        rep.add("ok" if "açılıyor" in reply else "err", reply, task_id); log_history(goal, reply, 0); return reply
    if not STATE.get("remote_ask") and ask_choice("Ajan ekranını GÖRÜP fare/klavyeyi kullanarak şu görevi yapmak istiyor:\n   «%s»\nEkran görüntüleri analiz için yapay zekâya gönderilir." % goal[:300], scope="goal:screen_access") not in ("e", "a"):
        rep.add("err", "Kullanıcı ekran erişimine izin vermedi; görev iptal.", task_id); log_history(goal, "izin verilmedi", 0); return "Kullanıcı izin vermedi."
    approve_all = False; history = []; skips = 0; STATE["working"] = True; STATE["stop"] = False
    try:
        for step in range(1, MAX_STEPS + 1):
            if STATE["stop"] or STATE["quit"]:
                rep.add("err", "Görev durduruldu.", task_id); log_history(goal, "durduruldu", step - 1); return "Durduruldu."
            STATE["text"] = "ajan çalışıyor (%d/%d)" % (step, MAX_STEPS)
            b64, sw, sh, rw, rh = capture_screen()
            rep.add("step", "Adım %d: ekran analiz ediliyor…" % step, task_id); rep.flush()
            try:
                r = call("aethrionDeskAgentStep", {"token": token, "goal": goal, "screenshot": b64, "width": sw, "height": sh, "history": history[-8:], "step": step})
            except RuntimeError as e:
                msg = "Bağlantı sorunu nedeniyle görev bekletildi: " + str(e)
                rep.add("err", msg, task_id); log_history(goal, msg, step - 1)
                return msg
            a = valid_action(r.get("action"))
            thought = r.get("thought", "")
            if a["type"] == "done":
                rep.add("ok", "Görev tamamlandı: " + (a.get("message") or thought), task_id); log_history(goal, a.get("message", "tamam"), step); return a.get("message") or "Tamamlandı."
            if a["type"] == "ask_user":
                rep.add("ask", "Ajan sana soruyor: " + (a.get("message") or thought), task_id); log_history(goal, "kullanıcıya soruldu", step); return "Ajan soruyor: " + (a.get("message") or "")
            line = describe(a)
            rep.add("step", "Adım %d: %s%s" % (step, line, (" — " + thought) if thought else ""), task_id)
            # Shell/terminal actions never receive permanent approval. Other actions can
            # be approved once per task or permanently by their individual action type.
            scope = "goal:" + a["type"] if a["type"] in POINTER_ACTIONS + ("type", "key", "scroll", "hscroll", "open_url", "wait") else None
            high = True
            if STATE.get("remote_ask"):
                # Telefondan verilen görev: gönderme eylemi izindir; yalnızca RİSKLİ adımlar telefondan onay ister.
                try:
                    import aethrion_pilot as _P
                    high = _P.classify_risk(a, thought)[0] == "high"
                except Exception:
                    high = True
            if a["type"] == "run" or (not approve_all and (high or not STATE.get("remote_ask"))):
                c = ask_choice("Adım %d/%d: %s\n   (%s)" % (step, MAX_STEPS, line, thought[:160]), allow_all=(a["type"] != "run"), scope=scope)
                if c == "h":
                    rep.add("err", "Kullanıcı bu adımı reddetti; görev durdu.", task_id); log_history(goal, "adım reddedildi", step); return "Adım reddedildi, görev durdu."
                if c == "t":
                    approve_all = True
            if a["type"] not in ("wait", "open_url", "run"):
                try:
                    fresh = capture_screen()
                except Exception:
                    fresh = None
                if fresh and skips < 2 and screen_changed(b64, fresh[0], a, sw, sh):
                    skips += 1
                    history.append("%s → ekran değişti, uygulanmadı; yeniden bakıldı" % line[:80])
                    rep.add("log", "   ekran değişti (pencere/açılır pencere/animasyon); eski koordinata dokunmadım, yeniden bakıyorum.", task_id)
                    continue
            skips = 0
            try:
                res = do_action(a, sw, sh, rw, rh)
            except Exception as e:
                res = "hata: " + str(e)[:160]
            history.append("%s → %s" % (line[:100], res[:100]))
            rep.add("log", "   sonuç: " + res, task_id)
            time.sleep(1.2)
        rep.add("err", "Adım sınırına (%d) ulaşıldı." % MAX_STEPS, task_id); log_history(goal, "adım sınırı", MAX_STEPS); return "Adım sınırına ulaşıldı."
    finally:
        STATE["working"] = False; STATE["text"] = "boşta"


def run_shell_command(arg, rep, task_id):
    if not arg.strip():
        return "Kullanım: cmd <komut>"
    if is_dangerous(arg):
        return "Bu komut güvenlik nedeniyle çalıştırılmaz."
    if ask_choice("Siteden KOMUT İSTEĞİ — bilgisayarında çalıştırılacak:\n   " + arg[:300]) != "e":
        return "Kullanıcı onaylamadı; çalıştırılmadı."
    try:
        r = subprocess.run(arg, shell=True, capture_output=True, text=True, timeout=60)
        out = ((r.stdout or "") + (r.stderr or "")).strip()
        return "çıkış kodu %d\n%s" % (r.returncode, out[:1200])
    except subprocess.TimeoutExpired:
        return "Komut 60 saniyede bitmedi; durduruldu."
    except Exception as e:
        return "Komut çalışmadı: " + str(e)[:200]


def handle_command(c, token, rep):
    kind, text, cid = c.get("kind", "cmd"), str(c.get("text", "")), str(c.get("id", ""))
    if kind == "stop":
        STATE["stop"] = True; rep.add("log", "Durdurma isteği alındı."); return False
    if remote_approve_enabled():
        STATE["remote_ask"] = lambda q, allow_all=False: remote_approve(q, token, rep, allow_all)
    try:
        return _handle_command(c, kind, text, cid, token, rep)
    finally:
        STATE["remote_ask"] = None


def _handle_command(c, kind, text, cid, token, rep):
    print("\n📥 " + text[:200])
    if kind == "goal":
        reply = run_goal(text, token, rep, cid)
    else:
        parts = text.split(None, 1)
        if parts and parts[0].lower() in ("cmd", "komut", "kabuk"):
            reply = run_shell_command(parts[1] if len(parts) > 1 else "", rep, cid)
        else:
            reply, stop = run_command(text)
            if stop:
                rep.add("ok", reply, cid); rep.flush(); return True
    print("📤 " + str(reply)[:300])
    rep.add("ok", str(reply), cid)
    return False


# ======================================================================== sesli sohbet yardımcıları
VOICE_RATE = 16000


def rms_int16(raw):
    """16-bit PCM bayt dizisinin ses şiddeti (RMS)."""
    a = array.array("h"); a.frombytes(raw[: len(raw) // 2 * 2])
    return 0.0 if not a else (sum(x * x for x in a) / len(a)) ** 0.5


def pcm_to_wav_b64(raw, rate=VOICE_RATE):
    buf = io.BytesIO()
    w = wave.open(buf, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(raw); w.close()
    return base64.b64encode(buf.getvalue()).decode("ascii")


def record_voice(stop_event, level_cb=None, max_seconds=20, silence_after=1.3, threshold=450, wait_forever=False):
    """Mikrofondan konuşmayı kaydeder; konuşma bittiğinde (sessizlik) ya da stop_event ile durur.
    wait_forever=True (canlı dinleme): konuşma başlayana kadar süresiz bekler, bellekte yalnızca son 0,5 sn tutar.
    Ses algılanmazsa '' döner. Mikrofon bileşeni yoksa RuntimeError."""
    try:
        import sounddevice as sd
    except Exception:
        raise RuntimeError("Mikrofon bileşeni (sounddevice) bulunamadı; yazarak sohbet edebilirsin.")
    chunks = []; heard = 0.0; quiet = 0.0; t0 = time.time(); block = int(VOICE_RATE * 0.1); started = None
    try:
        with sd.RawInputStream(samplerate=VOICE_RATE, channels=1, dtype="int16", blocksize=block) as st:
            while not stop_event.is_set() and (time.time() - (started or t0) < max_seconds or (wait_forever and started is None)):
                data, _ = st.read(block); raw = bytes(data); chunks.append(raw)
                lv = rms_int16(raw)
                if level_cb:
                    level_cb(lv)
                if lv > threshold:
                    heard += 0.1; quiet = 0.0
                    if started is None and heard > 0.2:
                        started = time.time()
                elif heard > 0.4:
                    quiet += 0.1
                    if quiet >= silence_after:
                        break
                elif wait_forever and started is None:
                    heard = 0.0
                    if len(chunks) > 6:
                        del chunks[:-5]  # konuşma öncesi kısa tampon
                elif time.time() - t0 > 8 and heard == 0:
                    break  # hiç konuşulmadı
    except Exception as e:
        raise RuntimeError("Mikrofon açılamadı: " + str(e)[:120])
    return pcm_to_wav_b64(b"".join(chunks)) if heard > 0.3 else ""


class Speaker(object):
    """İşletim sisteminin kendi sesiyle (Windows SAPI / macOS say / Linux espeak) yanıtı seslendirir."""
    def __init__(self):
        self.proc = None

    @property
    def speaking(self):
        return bool(self.proc and self.proc.poll() is None)

    def stop(self):
        if self.speaking:
            try:
                self.proc.terminate()
            except Exception:
                pass
        self.proc = None

    def say(self, text, wait=True):
        text = re.sub(r"[`*_#>~|]+", " ", re.sub(r"https?://\S+", " bağlantı ", str(text or "")))[:1500].strip()
        if not text:
            return
        self.stop(); env = dict(os.environ); sysname = platform.system()
        try:
            if sysname == "Windows":
                env["AE_TTS"] = text
                ps = ("Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;"
                      "$v=$s.GetInstalledVoices()|Where-Object{$_.VoiceInfo.Culture.Name -eq 'tr-TR'}|Select-Object -First 1;"
                      "if($v){$s.SelectVoice($v.VoiceInfo.Name)};$s.Speak($env:AE_TTS)")
                self.proc = subprocess.Popen(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-Command", ps], env=env, creationflags=0x08000000)
            elif sysname == "Darwin":
                self.proc = subprocess.Popen(["say", "-v", "Yelda", text])
            else:
                import shutil
                cmd = (["spd-say", "-l", "tr", "-w", text] if shutil.which("spd-say") else ["espeak", "-v", "tr", text] if shutil.which("espeak") else None)
                if not cmd:
                    return
                self.proc = subprocess.Popen(cmd)
        except Exception:
            self.proc = None; return
        if wait and self.proc:
            try:
                self.proc.wait(timeout=180)
            except Exception:
                self.stop()



def make_icon(color):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((2, 2, 62, 62), radius=16, fill=color)
    try:
        f = ImageFont.truetype("arialbd.ttf", 44)
    except Exception:
        try: f = ImageFont.truetype("DejaVuSans-Bold.ttf", 44)
        except Exception: f = ImageFont.load_default()
    d.text((32, 33), "A", fill="white", font=f, anchor="mm")
    return im


def start_tray(on_show=None):
    """Bildirim alanında «A» simgesi: mavi = hazır, yeşil = ajan çalışıyor. pystray yoksa sessizce atlanır."""
    try:
        import pystray
    except Exception:
        return None
    try:
        def status(_=None):
            return "AETHRION · " + STATE["text"]
        def toggle(icon, item):
            STATE["paused"] = not STATE["paused"]; STATE["text"] = "duraklatıldı" if STATE["paused"] else "boşta"
        def stop_task(icon, item):
            STATE["stop"] = True
        def quit_app(icon, item):
            STATE["quit"] = True; icon.stop()
        items = []
        if on_show:
            items.append(pystray.MenuItem("Pencereyi göster", lambda icon, item: on_show()))
        items.extend([pystray.MenuItem(lambda i: status(), None, enabled=False),
                      pystray.MenuItem(lambda i: "Sürdür" if STATE["paused"] else "Duraklat", toggle),
                      pystray.MenuItem("Görevi durdur", stop_task), pystray.MenuItem("Çıkış", quit_app)])
        menu = pystray.Menu(*items)
        icon = pystray.Icon("aethrion", make_icon("#1f4fc6"), status(), menu)
        def updater():
            last = None
            while not STATE["quit"]:
                cur = (STATE["working"], STATE["text"])
                if cur != last:
                    try:
                        icon.icon = make_icon("#0e9a68" if STATE["working"] else ("#8a97b1" if STATE["paused"] else "#1f4fc6")); icon.title = status()
                    except Exception:
                        pass
                    last = cur
                time.sleep(0.7)
        icon.run_detached(); threading.Thread(target=updater, daemon=True).start()
        return icon
    except Exception:
        return None


# ======================================================================== konsolda yazılı + sesli sohbet
CHAT_HISTORY = []


def _p(*args):
    try:
        print(*args)
    except UnicodeEncodeError:
        print(" ".join(str(x) for x in args).encode("ascii", "replace").decode("ascii"))

CHAT_HELP = ("Burada doğrudan yazarak sohbet edebilirsin. Sesle konuşmak için «ses» yaz + Enter (konuş, susunca yanıtlar). "
             "Sesli yanıtı kapatmak/açmak: «sessiz» / «sesli». Komutlar: ping, bilgi, yardim, cmd <komut>… Çıkış: Ctrl+C.")
_SPEAKER = {"obj": None, "mute": False}


def _console_reply(token, text, wav):
    """Yazılı ya da sesli mesajı sohbete gönderir, yanıtı yazar ve sesli okur."""
    token = STATE.get("token") or token
    r = call("aethrionDeskChat", {"token": token, "text": text, "audio": wav, "history": CHAT_HISTORY[-10:]})
    heard = ((r or {}).get("heard") or text or "").strip(); reply = ((r or {}).get("reply") or "").strip()
    if wav and heard:
        _p("🗣️  Duyduğum: " + heard)
    if heard:
        CHAT_HISTORY.append({"role": "user", "text": heard})
    CHAT_HISTORY.append({"role": "assistant", "text": reply})
    _p("🤖 " + reply)
    if reply and not _SPEAKER["mute"]:
        if _SPEAKER["obj"] is None:
            _SPEAKER["obj"] = Speaker()
        _SPEAKER["obj"].say(reply)


def console_voice_turn(token):
    _p("🎤 Dinliyorum… konuş (sustuğunda göndereceğim).")
    ev = threading.Event()
    try:
        wav = record_voice(ev)
    except RuntimeError as e:
        _p("⚠️ " + str(e) + "\n   Mikrofon için: pip install sounddevice  (yazarak sohbet çalışmaya devam eder)"); return
    if not wav:
        _p("Ses algılanmadı. Mikrofonun açık ve doğru seçili olduğundan emin ol."); return
    _console_reply(token, "", wav)


def console_chat_line(line, token, rep):
    t = line.strip()
    if not t:
        return
    low = t.lower()
    if low in ("ses", "/ses", "konus", "konuş", "mikrofon"):
        console_voice_turn(token); return
    if low in ("sessiz", "/sessiz"):
        _SPEAKER["mute"] = True; _p("🔇 Sesli yanıt kapalı."); return
    if low in ("sesli", "/sesli"):
        _SPEAKER["mute"] = False; _p("🔊 Sesli yanıt açık."); return
    if low in ("?", "yardim", "yardım", "help"):
        _p(CHAT_HELP + "\n" + HELP); return
    first = low.split(None, 1)[0]
    if first in ("cmd", "komut", "kabuk", "ping", "bilgi", "mac", "ac", "aç", "uygulama", "ekran", "kapat", "wol-durum", "wol-durumu", "wol-hazirla", "wol-hazirlik", "wol-izin", "wol-izin-ekle", "wol-izin-kaldir", "wol-izin-sil", "uyandir", "uyandır", "wake", "uzak-kontrol-hazirla", "uzak-kontrol-hazırla", "uzak-kontrol-kapat", "uzak-kontrolü-kapat", "uygulama", "telefon", "kumanda", "guc", "güç", "power"):
        parts = t.split(None, 1)
        if first in ("cmd", "komut", "kabuk"):
            _p("📤 " + str(run_shell_command(parts[1] if len(parts) > 1 else "", rep, "")))
        else:
            reply, stop = run_command(t)
            _p("📤 " + str(reply))
            if stop:
                STATE["quit"] = True
        return
    _console_reply(token, t, "")


def _read_console_line():
    """Onay sorusu sırasında tuşları çalmaz; satırı Enter'a kadar okur. Kapanışta None."""
    buf = ""
    if os.name == "nt":
        import msvcrt
        while not STATE["quit"]:
            if STATE["asking"] or not msvcrt.kbhit():
                time.sleep(0.05); continue
            ch = msvcrt.getwch()
            if ch in ("\r", "\n"):
                sys.stdout.write("\n"); return buf
            if ch == "\x03":
                raise KeyboardInterrupt
            if ch == "\x08":
                if buf:
                    buf = buf[:-1]; sys.stdout.write("\b \b")
            elif ch in ("\x00", "\xe0"):
                msvcrt.getwch()
            else:
                buf += ch; sys.stdout.write(ch)
            sys.stdout.flush()
        return None
    import select
    while not STATE["quit"]:
        if STATE["asking"]:
            time.sleep(0.05); continue
        ready, _, _ = select.select([sys.stdin], [], [], 0.3)
        if ready:
            ln = sys.stdin.readline()
            return None if ln == "" else ln.rstrip("\n")
    return None


def console_chat_loop(token, rep):
    _p(CHAT_HELP)
    while not STATE["quit"]:
        try:
            line = _read_console_line()
        except KeyboardInterrupt:
            STATE["quit"] = True; return
        except Exception:
            time.sleep(1); continue
        if line is None:
            return
        try:
            console_chat_line(line, token, rep)
        except RuntimeError as e:
            _p("⚠️ " + str(e)[:200])
        except Exception as e:
            _p("⚠️ Beklenmeyen hata: " + str(e)[:200])


def banner():
    print("AETHRION Masaüstü Ajanı v2\n" + "-" * 30)
    print("Yaptığın her şey için bu pencereden ONAY istenir. Çıkmak: Ctrl+C. Yeniden bağlamak: --yeniden-bagla")



def build_cmd_launcher(executable, script=None):
    """Return a CMD shim that starts the installed agent and preserves user arguments."""
    command = subprocess.list2cmdline([os.path.abspath(executable)])
    if script:
        command += " " + subprocess.list2cmdline([os.path.abspath(script)])
    return "@echo off\r\n" + command + " %*\r\n"


def path_with_entry(current_path, entry):
    """Append a user PATH entry once, using Windows case-insensitive comparison."""
    parts = [p.strip().strip('"') for p in (current_path or "").split(os.pathsep) if p.strip()]
    target = os.path.normcase(os.path.abspath(entry))
    if not any(os.path.normcase(os.path.abspath(p)) == target for p in parts):
        parts.append(os.path.abspath(entry))
    return os.pathsep.join(parts)


def ensure_cmd_launcher():
    """Install the aethrion command for this Windows user without admin rights."""
    if os.name != "nt":
        return False
    try:
        import winreg
        bin_dir = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "AETHRION", "bin")
        os.makedirs(bin_dir, exist_ok=True)
        launcher = build_cmd_launcher(sys.executable) if getattr(sys, "frozen", False) else build_cmd_launcher(sys.executable, os.path.abspath(__file__))
        with open(os.path.join(bin_dir, "aethrion.cmd"), "w", encoding="utf-8", newline="") as f:
            f.write(launcher)
        key = winreg.CreateKey(winreg.HKEY_CURRENT_USER, r"Environment")
        try:
            try:
                current, _ = winreg.QueryValueEx(key, "Path")
            except OSError:
                current = ""
            updated = path_with_entry(current, bin_dir)
            if updated != current:
                winreg.SetValueEx(key, "Path", 0, winreg.REG_EXPAND_SZ, updated)
        finally:
            winreg.CloseKey(key)
        # Notify Explorer and newly opened terminals about the updated user PATH.
        try:
            import ctypes
            ctypes.windll.user32.SendMessageTimeoutW(0xFFFF, 0x001A, 0, "Environment", 0x0002, 5000, None)
        except Exception:
            pass
        return True
    except Exception as exc:
        print("[AETHRION] CMD kisayolu otomatik kurulamadı: " + str(exc)[:160])
        return False


def choose_start_mode(argv=None, interactive=None, input_fn=None):
    """Choose the GUI panel or phone-control agent when launched from a terminal."""
    try:
        if sys.stdout is not None and hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    args = list(sys.argv[1:] if argv is None else argv)
    if "--uygulama" in args:
        return "app"
    if "--kumanda" in args:
        return "phone"
    if interactive is None:
        try:
            interactive = sys.stdin is not None and sys.stdin.isatty()
        except Exception:
            interactive = False
    if not interactive:
        return "phone"
    reader = input if input_fn is None else input_fn
    print("\nAETHRION başlatma modu")
    print("  1) Masaüstü uygulaması — ayrı paneli aç")
    print("  2) Telefon kumandası — ajanı başlat")
    while True:
        choice = reader("Seçimin [2]: ").strip().lower()
        if choice in ("", "2", "telefon", "kumanda", "k"):
            return "phone"
        if choice in ("1", "uygulama", "a"):
            return "app"
        print("Geçersiz seçim. 1 veya 2 gir.")


def launch_desktop_app():
    """Open the bundled desktop panel in this process."""
    import aethrion_app
    aethrion_app.App().run()


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    if "--pilot" in sys.argv:
        import aethrion_pilot
        return aethrion_pilot.main([a for a in sys.argv[1:] if a != "--pilot"])
    global INSTALLATION_ID
    INSTALLATION_ID = get_installation_id()
    banner()
    if "--yeniden-bagla" in sys.argv:
        clear_config()
    token, name = connect()
    STATE["token"] = token
    ensure_quick_choice()
    start_tray()
    rep = Reporter(token)
    start_live_sender(token, Reporter(token))
    rep.add("state", "Ajan çevrimiçi · " + platform.node() + " · " + plat())
    STATE["text"] = "boşta"
    print("✅ Hazır. Siteden komut bekleniyor… (tepside «A» simgesi çalışır; ekran/komut için izin istenir)")
    if sys.stdin is not None and "--sohbetsiz" not in sys.argv:
        threading.Thread(target=console_chat_loop, args=(token, rep), daemon=True).start()
    while not STATE["quit"]:
        try:
            if STATE["paused"]:
                call("aethrionDeskPull", {"token": token, "state": "duraklatıldı", "platform": plat()}); time.sleep(3); continue
            r = call("aethrionDeskPull", {"token": token, "state": STATE["text"], "platform": plat()}, timeout=20)
            for c in (r or {}).get("commands", []):
                PENDING.append(c)
            while PENDING:
                if handle_command(PENDING.popleft(), token, rep):
                    rep.flush(); return
                rep.flush()
            rep.flush()
        except RuntimeError as e:
            msg = str(e)
            if "OTURUM_KAPALI" in msg:
                print("\n🔒 OTURUM KAPALI — bu cihaz hesabından kaldırılmış veya oturum geçersiz.")
                clear_config(); print("Yeniden bağlanmak için kod/QR gösteriliyor…")
                token, name = connect(); STATE["token"] = token; rep = Reporter(token); continue
            print("⚠️ " + msg); time.sleep(4)
        time.sleep(2)


if __name__ == "__main__":
    try:
        if ensure_cmd_launcher():
            print("[AETHRION] CMD komutu hazır. Yeni CMD penceresinde aethrion yazabilirsin.")
        mode = choose_start_mode()
        if mode == "app":
            launch_desktop_app()
            sys.exit(0)
    except (KeyboardInterrupt, EOFError):
        print("\nBaşlatma iptal edildi.")
        sys.exit(0)
    code = 0
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nAjan kapatıldı.")
    except RuntimeError as e:
        print("Hata: " + str(e)); code = 1
    STATE["quit"] = True
    if getattr(sys, "frozen", False):  # çift tıklanan program penceresi hemen kapanmasın
        try: input("\nKapatmak için Enter'a bas…")
        except Exception: pass
    sys.exit(code)
