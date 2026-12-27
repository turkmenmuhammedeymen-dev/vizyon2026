#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AETHRION Pilot — ekranı izleyip sesle/yazıyla komutla işi senin yerine yapan masaüstü yardımcısı.

Nasıl çalışır
  * Her yerden tek kısayol: Ctrl+Alt+Boşluk. BASILI TUT = konuş, bırak = çalıştır. Kısa bas = Pilot çubuğunu aç/kapat.
  * Ekranı adım adım izler; ekran değişir değişmez bir sonraki adıma geçer (sabit bekleme yok).
  * Tıkladığı yeri önce halkayla gösterir; yaptığı her adım kayıt olarak görünür.
  * «göster: …» / «nerede …» ile sadece işaretletebilirsin (hiçbir şeye dokunmaz): «göster: kaydet düğmesi».
  * Mesaj gönderme, silme, ödeme, şifre, komut çalıştırma gibi riskli adımlar AÇIK ONAY bekler (süre dolunca «hayır» sayılır).
  * Riskli olmayan adımlarda kısa bir iptal penceresi görünür: Esc veya «İptal».
  * Durdurmak için Esc'e art arda iki kez bas ya da «Dur» düğmesi.
  * Windows, macOS, Linux ve Pardus'ta çalışır (tkinter). Kısayol ve ses için isteğe bağlı: pynput, sounddevice.
Gizlilik: Pilot kendi başına veri toplamaz. Ekran görüntüleri yalnızca AETHRION hesabının ajan servisine analiz için gider.
"""
import hashlib, json, os, platform, re, sys, threading, time, unicodedata

import aethrion_agent as A

APP_NAME = "AETHRION Pilot"
DEFAULTS = {"hotkey": "ctrl+alt+space", "mode": "gozetimli", "speak": False, "consent": False}
MODES = {"gozetimli": "Gözetimli (önerilen)", "her-adim": "Her adımda sor"}
CANCEL_WINDOW = 1.6        # riskli olmayan adımda iptal penceresi (sn)
RISK_TIMEOUT = 60          # riskli adımda onay bekleme (sn); dolunca hayır
SETTLE_MAX = 2.6           # eylemden sonra ekranın oturmasını bekleme üst sınırı (sn)
SETTLE_POLL = 0.35

HIGH_WORDS = ("gonder", "send", "sil", "delete", "ode", "odeme", "pay", "payment", "satin", "buy", "purchase", "checkout",
              "order", "siparis", "onayla", "confirm", "transfer", "havale", "eft", "sifre", "password", "parola",
              "submit", "yayinla", "publish")
HIGH_URL = ("bank", "banka", "pay", "odeme", "checkout", "secure", "wallet", "cuzdan", "paypal", "iyzico", "stripe")
HIGH_KEYS = ("alt+f4", "ctrl+shift+delete", "ctrl+w", "delete", "cmd+q", "ctrl+q", "cmd+delete")


def fold(text):
    t = unicodedata.normalize("NFKD", str(text or "").lower())
    t = "".join(c for c in t if not unicodedata.combining(c))
    return t.translate(str.maketrans({"ı": "i", "ğ": "g", "ü": "u", "ş": "s", "ö": "o", "ç": "c"}))


def classify_risk(action, thought=""):
    """(seviye, neden). 'high' = açık onay şart; 'low' = iptal penceresiyle ilerler."""
    t = action.get("type")
    if t == "run":
        return "high", "Komut çalıştırma"
    if t == "key":
        combo = fold("+".join(k.strip() for k in str(action.get("keys", "")).split("+")))
        if combo in HIGH_KEYS:
            return "high", "Tehlikeli tuş: " + combo
    if t == "open_url":
        u = fold(action.get("url", ""))
        host = re.sub(r"^[a-z]+://", "", u).split("/")[0]
        for w in HIGH_URL:
            if w in host:
                return "high", "Ödeme/banka benzeri adres"
    blob = fold(A.describe(action) + " " + str(thought or ""))
    if t in A.POINTER_ACTIONS + ("key", "type"):
        for w in HIGH_WORDS:
            if re.search(r"(^|[^a-z])" + re.escape(w) + r"([^a-z]|$)", blob) or (len(w) > 4 and w in blob):
                return "high", "Geri alınması zor işlem: «%s»" % w
    return "low", ""


def screen_sig(b64):
    return hashlib.md5(str(b64).encode("ascii", "ignore")).hexdigest()


class Settings(object):
    def __init__(self, path=None):
        self.path = path or os.path.join(A.HOME, "pilot.json")
        self.data = dict(DEFAULTS)
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                d = json.load(f)
            if isinstance(d, dict):
                for k in DEFAULTS:
                    if k in d and type(d[k]) is type(DEFAULTS[k]):
                        self.data[k] = d[k]
        except (OSError, ValueError):
            pass
        if self.data["mode"] not in MODES:
            self.data["mode"] = DEFAULTS["mode"]

    def save(self):
        try:
            os.makedirs(os.path.dirname(self.path), exist_ok=True)
            with open(self.path, "w", encoding="utf-8") as f:
                json.dump(self.data, f, ensure_ascii=False, indent=1)
            try:
                os.chmod(self.path, 0o600)
            except OSError:
                pass
        except OSError:
            pass

    def __getitem__(self, k):
        return self.data[k]

    def __setitem__(self, k, v):
        self.data[k] = v; self.save()


def permission_help():
    s = platform.system()
    if s == "Darwin":
        return ("macOS: Sistem Ayarları → Gizlilik ve Güvenlik içinde AETHRION için «Erişilebilirlik», «Ekran Kaydı» "
                "ve «Mikrofon» izinlerini aç; ardından uygulamayı yeniden başlat.")
    if s == "Linux":
        wl = os.environ.get("XDG_SESSION_TYPE", "").lower() == "wayland"
        return ("Linux: " + ("Wayland oturumunda fare/klavye kontrolü ve genel kısayol kısıtlıdır; girişte «X11/Xorg» oturumunu seç. "
                if wl else "X11 oturumu algılandı. ") + "Gerekenler: python3-tk, scrot, libportaudio2.")
    return "Windows: Bazı yönetici pencerelerini (UAC) kontrol edebilmek için Pilot'u yönetici olarak çalıştırman gerekebilir."


CAP_LOCK = threading.Lock()


def grab():
    """Ekran yakalamayı kilitler: canlı izleyici ve ana döngü aynı anda yakalamaz."""
    with CAP_LOCK:
        return A.capture_screen()


class LiveWatcher(object):
    """Görev sürerken ekranı ~2 kare/sn izler: ne zaman değiştiğini ve ne zaman oturduğunu bilir.
    Böylece sabit bekleme yok; eylemden sonra ekran değişip durulur durulmaz sonraki adıma geçilir."""

    def __init__(self, capture=grab, interval=0.5, clock=time.time):
        self.capture, self.interval, self.clock = capture, interval, clock
        self.shot = None; self.sig = None; self.changed_at = 0.0; self.changes = 0
        self._stop = threading.Event(); self._t = None; self._lock = threading.Lock()

    def tick(self):
        try:
            shot = self.capture()
        except Exception:
            return False
        sig = screen_sig(shot[0])
        with self._lock:
            ch = sig != self.sig
            if ch:
                self.sig = sig; self.changed_at = self.clock(); self.changes += 1
            self.shot = shot
        return ch

    def snapshot(self):
        with self._lock:
            return self.shot, self.sig, self.changed_at

    def start(self):
        if self._t and self._t.is_alive():
            return
        self._stop.clear()
        def loop():
            while not self._stop.is_set():
                self.tick(); self._stop.wait(self.interval)
        self._t = threading.Thread(target=loop, daemon=True); self._t.start()

    def stop(self):
        self._stop.set()


class Pilot(object):
    """Arayüzden bağımsız çekirdek: ekran → adım → onay → eylem döngüsü."""

    def __init__(self, token, settings, gate, log=None, state=None, point=None, speak=None, live=True):
        self.live = live; self.watcher = None
        self.token, self.settings, self.gate = token, settings, gate
        self.log = log or (lambda kind, text: None)
        self.state = state or (lambda s: None)
        self.point = point or (lambda x, y, hold=0.42: None)
        self.speak = speak or (lambda t: None)
        self.stop_event = threading.Event()
        self.busy = False

    def stop(self):
        self.stop_event.set(); A.STATE["stop"] = True

    def stopped(self):
        return self.stop_event.is_set() or A.STATE.get("stop") or A.STATE.get("quit")

    def settle(self, before_sig):
        """Eylemden sonra ekran değişip durulana (ya da en çok SETTLE_MAX sn) kadar bekler; son görüntüyü döner."""
        t0 = time.time(); last = None; w = getattr(self, "watcher", None)
        while time.time() - t0 < SETTLE_MAX and not self.stopped():
            time.sleep(SETTLE_POLL)
            if w is not None:
                shot, sig, at = w.snapshot()
                if shot is not None:
                    last = shot
                    if sig != before_sig and w.clock() - at >= 0.3:
                        break
                continue
            try:
                shot = grab()
            except Exception:
                return None
            last = shot
            if screen_sig(shot[0]) != before_sig:
                time.sleep(0.25)  # animasyon bitsin
                break
        return last

    @staticmethod
    def parse_show(goal):
        """«göster: …», «nerede …», «show: …» → (True, soru). Yalnızca işaretler, hiçbir şeye tıklamaz/yazmaz."""
        m = re.match(r"^\s*(goster|show|nerede|nerde|where)\b[\s:,-]*(.*)$", fold(goal))
        if not m or not m.group(2).strip():
            return False, goal
        raw = str(goal).strip(); rest = m.group(2).strip()
        return True, raw[len(raw) - len(rest):] if len(raw) >= len(rest) else rest

    def run(self, goal):
        goal = str(goal or "").strip()[:600]
        if not goal:
            return "Boş görev."
        show, question = self.parse_show(goal)
        if show:
            return self.run_show(question)
        self.stop_event.clear(); A.STATE["stop"] = False; self.busy = True
        history, steps, skips = [], 0, 0
        self.watcher = LiveWatcher() if self.live else None
        if self.watcher:
            self.watcher.start()
        try:
            self.state("çalışıyor"); self.log("task", "Görev: " + goal)
            shot = None
            for step in range(1, A.MAX_STEPS + 1):
                if self.stopped():
                    self.log("err", "Durduruldu."); A.log_history(goal, "durduruldu", steps); return "Durduruldu."
                steps = step
                if shot is None:
                    shot = grab()
                b64, sw, sh, rw, rh = shot
                self.state("izliyor (%d/%d)" % (step, A.MAX_STEPS))
                try:
                    r = A.call("aethrionDeskAgentStep", {"token": self.token, "goal": goal, "screenshot": b64, "width": sw,
                                                        "height": sh, "history": history[-8:], "step": step})
                except RuntimeError as e:
                    msg = "Bağlantı sorunu: " + str(e)[:160]
                    self.log("err", msg); A.log_history(goal, msg, step - 1); return msg
                a = A.valid_action(r.get("action")); thought = str(r.get("thought", ""))
                if a["type"] == "done":
                    msg = a.get("message") or thought or "Tamamlandı."
                    self.log("ok", "Bitti: " + msg); A.log_history(goal, msg, step); self.speak(msg); return msg
                if a["type"] == "ask_user":
                    msg = a.get("message") or thought or "Devam etmem için bilgi lazım."
                    self.log("ask", msg); A.log_history(goal, "kullanıcıya soruldu", step); self.speak(msg); return msg
                line = A.describe(a)
                risk, why = classify_risk(a, thought)
                self.log("step", "%d. %s%s" % (step, line, (" — " + thought[:140]) if thought else ""))
                explicit = risk == "high" or self.settings["mode"] == "her-adim"
                verdict = self.gate(line, thought, risk, why, explicit)
                if verdict != "yes" or self.stopped():
                    self.log("err", "Adım iptal edildi" + (" (" + why + ")" if why and verdict != "yes" else "") + "; görev durdu.")
                    A.log_history(goal, "adım reddedildi", step); return "İptal edildi."
                if a["type"] in A.POINTER_ACTIONS:
                    try:
                        x, y = A.scale_point(a.get("x", 0), a.get("y", 0), sw, sh, rw, rh); self.point(x, y)
                    except Exception:
                        pass
                # Canlı doğrulama: onay beklerken/animasyonda ekran değiştiyse eski koordinata dokunma, yeniden bak.
                if a["type"] not in ("wait", "open_url", "run"):
                    try:
                        fresh = grab()
                    except Exception:
                        fresh = None
                    if fresh and skips < 2 and A.screen_changed(b64, fresh[0], a, sw, sh):
                        skips += 1
                        history.append("%s → ekran değişti, uygulanmadı; yeniden bakıldı" % line[:80])
                        self.log("log", "   ekran değişti; eski koordinata dokunmadım, yeniden bakıyorum.")
                        shot = fresh; continue
                skips = 0
                sig = screen_sig(b64)
                try:
                    res = A.do_action(a, sw, sh, rw, rh)
                except Exception as e:
                    res = "hata: " + str(e)[:160]
                history.append("%s → %s" % (line[:100], res[:100]))
                self.log("log", "   " + res[:200])
                shot = self.settle(sig)
            self.log("err", "Adım sınırına (%d) ulaşıldı." % A.MAX_STEPS); A.log_history(goal, "adım sınırı", A.MAX_STEPS)
            return "Adım sınırına ulaşıldı."
        finally:
            w = getattr(self, "watcher", None)
            if w is not None:
                w.stop()
            self.watcher = None; self.busy = False; self.state("hazır")


    def run_show(self, question):
        """Skydive'daki «şu düğme nerede?» gibi: ilgili öğeyi ekranda halkayla işaretler; hiçbir eylem uygulamaz."""
        self.stop_event.clear(); A.STATE["stop"] = False; self.busy = True
        prompt = ("SADECE GÖSTER: hiçbir şeye tıklama, yazma veya tuşa basma. Aşağıdaki sorunun cevabı olan öğenin üzerine "
                  "tek bir tıklama eylemi ver (yalnızca konumunu göstermek için), thought alanında kısaca nerede olduğunu ve ne işe yaradığını söyle. "
                  "Öğe ekranda yoksa done ver ve nerede bulunabileceğini anlat. Soru: " + question)
        try:
            self.state("bakıyorum"); self.log("task", "Gösterilecek: " + question)
            for step in range(1, 4):
                if self.stopped():
                    return "Durduruldu."
                b64, sw, sh, rw, rh = grab()
                try:
                    r = A.call("aethrionDeskAgentStep", {"token": self.token, "goal": prompt, "screenshot": b64, "width": sw,
                                                        "height": sh, "history": [], "step": step})
                except RuntimeError as e:
                    msg = "Bağlantı sorunu: " + str(e)[:160]; self.log("err", msg); return msg
                a = A.valid_action(r.get("action")); thought = str(r.get("thought", "")).strip()
                if a["type"] in ("click", "double_click", "right_click"):
                    x, y = A.scale_point(a.get("x", 0), a.get("y", 0), sw, sh, rw, rh)
                    self.point(x, y, 2.6)
                    msg = ("Burada: " + thought) if thought else "Burada."
                    self.log("ok", msg); self.speak(msg); return msg
                if a["type"] in ("done", "ask_user"):
                    msg = a.get("message") or thought or "Ekranda bulamadım."
                    self.log("ok", msg); self.speak(msg); return msg
                self.log("log", "(gösterme modunda eylem uygulanmadı: %s)" % A.describe(a))
            msg = "Ekranda net bir yer bulamadım."; self.log("err", msg); return msg
        finally:
            self.busy = False; self.state("hazır")


class HotkeyTracker(object):
    """Genel kısayol durum makinesi (pynput'tan bağımsız, test edilebilir).
    feed('press'|'release', 'ctrl'|'alt'|'space'|'esc'|...) → olay listesi: hold_start, hold_end, tap, double_esc."""
    TAP_MAX = 0.35
    ESC_GAP = 0.65

    def __init__(self, combo="ctrl+alt+space", clock=time.time):
        self.combo = frozenset(k.strip() for k in combo.lower().split("+") if k.strip())
        self.down, self.active, self.t0, self.clock, self.esc_t = set(), False, 0.0, clock, 0.0

    @staticmethod
    def norm(k):
        k = str(k).lower().replace("key.", "")
        k = {"ctrl_l": "ctrl", "ctrl_r": "ctrl", "alt_l": "alt", "alt_r": "alt", "alt_gr": "alt", "cmd_l": "cmd", "cmd_r": "cmd",
             "shift_l": "shift", "shift_r": "shift", "escape": "esc"}.get(k, k)
        return k

    def feed(self, kind, key):
        k = self.norm(key); ev = []; now = self.clock()
        if kind == "press":
            self.down.add(k)
            if k == "esc":
                if now - self.esc_t <= self.ESC_GAP:
                    ev.append("double_esc"); self.esc_t = 0.0
                else:
                    self.esc_t = now
            if not self.active and self.combo <= self.down:
                self.active, self.t0 = True, now; ev.append("hold_start")
        else:
            self.down.discard(k)
            if self.active and k in self.combo:
                self.active = False
                dur = now - self.t0
                ev.append("tap" if dur < self.TAP_MAX else "hold_end")
        return ev


def start_hotkeys(tracker, on_event):
    """pynput varsa genel kısayol dinleyicisini başlatır; yoksa None (Pilot çubuğu yine tray/pencereden kullanılır)."""
    try:
        from pynput import keyboard
    except Exception:
        return None

    def name(key):
        try:
            if getattr(key, "char", None):
                return key.char.lower() if key.char else ""
        except Exception:
            pass
        return str(key).replace("Key.", "")

    def handler(kind):
        def h(key):
            try:
                for e in tracker.feed(kind, name(key)):
                    on_event(e)
            except Exception:
                pass
        return h
    try:
        lst = keyboard.Listener(on_press=handler("press"), on_release=handler("release"))
        lst.daemon = True; lst.start(); return lst
    except Exception:
        return None


def transcribe(token, wav):
    """Sesi AETHRION hesabının sohbet servisiyle yazıya çevirir (söylediğini döndürür)."""
    r = A.call("aethrionDeskChat", {"token": token, "text": "", "audio": wav, "history": []})
    return str((r or {}).get("heard") or "").strip()


def build_ui(settings, token, parent=None, with_tray=True):
    """Tk arayüzü. Dönen nesne: .root, .run() (bağımsız modda döngü)."""
    import tkinter as tk
    try:
        A.patch_tk_text(tk)
    except Exception:
        pass
    from tkinter import ttk
    BG, SURF, FG, MUT, LINE = "#07090c", "#0e1218", "#e8ecf2", "#9aa4b2", "#384354"
    ACC = "#1fe0a1"
    owns = parent is None
    root = tk.Tk() if owns else tk.Toplevel(parent)
    root.title(APP_NAME); root.configure(bg=BG)
    root.attributes("-topmost", True)
    if platform.system() == "Windows":
        root.overrideredirect(True)  # macOS/Linux'ta odak sorunu olmasın diye yalnızca Windows'ta çerçevesiz
    W = 620
    sw = root.winfo_screenwidth(); sh = root.winfo_screenheight()
    root.geometry("%dx%d+%d+%d" % (W, 74, max(0, (sw - W) // 2), max(0, sh - 190)))
    q = []; ql = threading.Lock()

    def ui(fn):
        with ql:
            q.append(fn)

    def pump():
        with ql:
            items, q[:] = q[:], []
        for f in items:
            try:
                f()
            except Exception:
                pass
        root.after(60, pump)

    top = tk.Frame(root, bg=SURF, highlightbackground=LINE, highlightthickness=1); top.pack(fill="both", expand=True)
    head = tk.Frame(top, bg=SURF); head.pack(fill="x", padx=8, pady=(6, 0))
    dot = tk.Label(head, text="●", fg=ACC, bg=SURF); dot.pack(side="left")
    status = tk.Label(head, text="Hazır", fg=MUT, bg=SURF, font=("Segoe UI", 9)); status.pack(side="left", padx=6)
    mode = tk.StringVar(value=settings["mode"])
    mm = ttk.Combobox(head, state="readonly", width=20, values=[MODES[k] for k in MODES]); mm.set(MODES[settings["mode"]]); mm.pack(side="right")
    def set_mode(_e=None):
        for k, v in MODES.items():
            if v == mm.get():
                settings["mode"] = k
    mm.bind("<<ComboboxSelected>>", set_mode)
    row = tk.Frame(top, bg=SURF); row.pack(fill="x", padx=8, pady=6)
    entry = tk.Entry(row, bg=BG, fg=FG, insertbackground=FG, relief="flat", font=("Segoe UI", 11), highlightbackground=LINE, highlightthickness=1)
    entry.pack(side="left", fill="x", expand=True, ipady=6, padx=(0, 6))
    mic = tk.Button(row, text="🎤", bg=BG, fg=FG, relief="flat", width=3, activebackground=ACC)
    mic.pack(side="left", padx=2)
    go = tk.Button(row, text="Çalıştır", bg=ACC, fg="#041a12", relief="flat", padx=10, font=("Segoe UI", 10, "bold")); go.pack(side="left", padx=2)
    stop = tk.Button(row, text="Dur", bg=BG, fg="#ff6b6b", relief="flat", padx=8); stop.pack(side="left", padx=2)
    gatebar = tk.Frame(top, bg="#1b1411")
    gate_lbl = tk.Label(gatebar, text="", fg=FG, bg="#1b1411", wraplength=W - 30, justify="left", font=("Segoe UI", 10)); gate_lbl.pack(anchor="w", padx=8, pady=(6, 2))
    gate_row = tk.Frame(gatebar, bg="#1b1411"); gate_row.pack(anchor="e", padx=8, pady=(0, 6))
    yes_b = tk.Button(gate_row, text="Onayla", bg=ACC, fg="#041a12", relief="flat", padx=12); yes_b.pack(side="left", padx=4)
    no_b = tk.Button(gate_row, text="İptal (Esc)", bg=BG, fg=FG, relief="flat", padx=12); no_b.pack(side="left")
    logbox = tk.Text(top, height=9, bg=BG, fg=MUT, relief="flat", wrap="word", font=("Consolas", 9), state="disabled")
    logs_on = {"v": False}

    def resize(h):
        g = root.geometry().split("+"); root.geometry("%dx%d+%s+%s" % (W, h, g[1], g[2]))

    def relayout():
        h = 74 + (80 if gatebar.winfo_manager() else 0) + (150 if logs_on["v"] else 0)
        resize(h)

    def toggle_log(_e=None):
        logs_on["v"] = not logs_on["v"]
        (logbox.pack(fill="x", padx=8, pady=(0, 8)) if logs_on["v"] else logbox.pack_forget()); relayout()
    status.bind("<Button-1>", toggle_log)
    tk.Label(head, text="▾ kayıt", fg=MUT, bg=SURF, font=("Segoe UI", 8)).pack(side="right", padx=8)

    def add_log(kind, text):
        def f():
            logbox.configure(state="normal"); logbox.insert("end", {"ok": "✓ ", "err": "✗ ", "step": "→ ", "task": "▶ ", "ask": "? "}.get(kind, "  ") + text + "\n")
            logbox.see("end"); logbox.configure(state="disabled")
            if kind in ("ok", "err", "ask"):
                status.configure(text=text[:80])
        ui(f)

    def set_state(s):
        ui(lambda: (status.configure(text=s), dot.configure(fg="#ffd24a" if s != "hazır" else ACC)))

    # ---- onay / iptal penceresi
    gate_res = {"v": None, "ev": threading.Event()}

    def gate(line, thought, risk, why, explicit):
        gate_res["v"] = None; gate_res["ev"].clear()
        def show():
            gate_lbl.configure(text=("⚠️ RİSKLİ — " + why + "\n" if risk == "high" else "") + line + (("\n" + thought[:140]) if thought else ""),
                               fg="#ffb4a8" if risk == "high" else FG)
            yes_b.configure(text="Onayla" if explicit else "Şimdi yap")
            gatebar.pack(fill="x"); relayout(); root.lift()
        ui(show)
        end = time.time() + (RISK_TIMEOUT if explicit else CANCEL_WINDOW)
        while time.time() < end and not gate_res["ev"].is_set() and not pilot.stopped():
            left = int(end - time.time() + 0.99)
            ui(lambda l=left: no_b.configure(text="İptal (Esc) · %d" % l))
            time.sleep(0.1)
        v = gate_res["v"] if gate_res["ev"].is_set() else (None if explicit else "yes")
        ui(lambda: (gatebar.pack_forget(), relayout()))
        return "yes" if v == "yes" and not pilot.stopped() else "no"

    def answer(v):
        gate_res["v"] = v; gate_res["ev"].set()
    yes_b.configure(command=lambda: answer("yes")); no_b.configure(command=lambda: answer("no"))

    # ---- işaret halkası
    def point(x, y, hold=0.42):
        def f():
            ring = tk.Toplevel(root); ring.overrideredirect(True); ring.attributes("-topmost", True)
            try:
                ring.attributes("-alpha", 0.55)
            except Exception:
                pass
            size = 44 if hold < 1 else 72
            ring.configure(bg=ACC); ring.geometry("%dx%d+%d+%d" % (size, size, int(x) - size // 2, int(y) - size // 2))
            ring.after(int(hold * 1000), ring.destroy)
        ui(f); time.sleep(hold + 0.03)

    speaker = {"o": None}
    def speak(t):
        if not settings["speak"]:
            return
        try:
            if speaker["o"] is None:
                speaker["o"] = A.Speaker()
            speaker["o"].say(t)
        except Exception:
            pass

    pilot = Pilot(token, settings, gate, log=add_log, state=set_state, point=point, speak=speak)

    def start_task(text):
        text = (text or "").strip()
        if not text or pilot.busy:
            return
        if not settings["consent"]:
            ok = {"v": False}
            ev = threading.Event()
            def ask():
                from tkinter import messagebox
                ok["v"] = messagebox.askyesno(APP_NAME, "Pilot ekranını görüp fare/klavyeyi senin adına kullanacak.\nEkran görüntüleri analiz için AETHRION hesabının servisine gönderilir.\nRiskli adımlar her zaman açık onay ister.\n\nİzin veriyor musun?\n\n" + permission_help(), parent=root)
                ev.set()
            ui(ask)
            def after():
                ev.wait()
                if ok["v"]:
                    settings["consent"] = True; start_task(text)
            threading.Thread(target=after, daemon=True).start(); return
        ui(lambda: entry.delete(0, "end"))
        threading.Thread(target=pilot.run, args=(text,), daemon=True).start()

    go.configure(command=lambda: start_task(entry.get()))
    entry.bind("<Return>", lambda e: start_task(entry.get()))
    stop.configure(command=pilot.stop)
    root.bind("<Escape>", lambda e: (answer("no") if gatebar.winfo_manager() else pilot.stop()))

    # ---- ses
    rec = {"ev": None}
    def voice_start():
        if rec["ev"] or pilot.busy:
            return
        ev = threading.Event(); rec["ev"] = ev; set_state("dinliyorum…")
        def work():
            try:
                wav = A.record_voice(ev, max_seconds=25, silence_after=2.5)
            except RuntimeError as e:
                add_log("err", str(e)); rec["ev"] = None; set_state("hazır"); return
            rec["ev"] = None
            if not wav:
                add_log("err", "Ses algılanmadı."); set_state("hazır"); return
            set_state("yazıya çevriliyor…")
            try:
                text = transcribe(token, wav)
            except RuntimeError as e:
                add_log("err", "Ses çözülemedi: " + str(e)[:120]); set_state("hazır"); return
            add_log("task", "Duyduğum: " + text)
            if text:
                start_task(text)
            else:
                set_state("hazır")
        threading.Thread(target=work, daemon=True).start()
    def voice_end():
        if rec["ev"]:
            rec["ev"].set()
    mic.bind("<ButtonPress-1>", lambda e: voice_start()); mic.bind("<ButtonRelease-1>", lambda e: voice_end())

    def toggle_window():
        def f():
            if root.state() == "withdrawn":
                root.deiconify(); root.lift(); entry.focus_force()
            else:
                root.withdraw()
        ui(f)

    def on_hotkey(ev):
        if ev == "hold_start":
            voice_start()
        elif ev == "hold_end":
            voice_end()
        elif ev == "tap":
            voice_end(); toggle_window()
        elif ev == "double_esc":
            pilot.stop(); answer("no"); add_log("err", "Esc ×2: durduruldu.")

    tracker = HotkeyTracker(settings["hotkey"])
    listener = start_hotkeys(tracker, on_hotkey)
    if listener is None:
        add_log("log", "Genel kısayol için: pip install pynput  (şimdilik çubuğu kullan). " + permission_help())
    else:
        add_log("log", "Kısayol: %s — basılı tut = konuş, kısa bas = çubuğu aç/kapat; Esc ×2 = durdur." % settings["hotkey"].replace("+", " + "))
        add_log("log", permission_help())
    if with_tray:
        try:
            A.start_tray(on_show=toggle_window)
        except Exception:
            pass
    def close():
        if owns:
            try:
                if listener:
                    listener.stop()
            except Exception:
                pass
            pilot.stop(); root.destroy()
        else:
            root.withdraw()
    tk.Button(head, text="✕", bg=SURF, fg=MUT, relief="flat", command=close, width=2).pack(side="right")
    root.protocol("WM_DELETE_WINDOW", close)
    drag = {}
    head.bind("<ButtonPress-1>", lambda e: drag.update(x=e.x_root - root.winfo_x(), y=e.y_root - root.winfo_y()))
    head.bind("<B1-Motion>", lambda e: root.geometry("+%d+%d" % (e.x_root - drag.get("x", 0), e.y_root - drag.get("y", 0))))
    root.after(60, pump)
    entry.focus_set()

    class H(object):
        pass
    h = H(); h.root, h.pilot, h.on_hotkey, h.toggle, h.close = root, pilot, on_hotkey, toggle_window, close
    h.run = root.mainloop if owns else (lambda: None)
    return h


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    A.INSTALLATION_ID = A.get_installation_id()
    print(APP_NAME + " başlıyor…")
    token, _name = A.connect()
    A.STATE["token"] = token
    settings = Settings()
    ui = build_ui(settings, token)
    print("Hazır: " + settings["hotkey"] + " (basılı tut = konuş).")
    ui.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())
