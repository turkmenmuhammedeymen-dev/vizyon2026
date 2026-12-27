"""AETHRION Masaüstü Uygulaması — pencereli ajan. Telefon/site komutlarını ve yerel görevleri alır;
telefon/site komutlarını da işler ve canlı durumu senkronlar. Her komut/ekran adımı için izin penceresi açılır."""
import datetime, json, math, os, platform, queue, subprocess, sys, threading, time
import tkinter as tk
from tkinter import ttk, scrolledtext

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aethrion_agent as ag
ag.patch_tk_text(tk)

BG, PANEL, FG, ACC, MUTED = "#071426", "#0e2038", "#e8f1ff", "#2c64d8", "#8fa3c4"

FEATURES = (
    "• Görev ver: ajan ekranını görüp fare/klavyeyi kullanarak yapar (her adım izne bağlı)\n"
    "• «cmd <komut>» ile terminal komutu çalıştır (her komut izne bağlı, tehlikeliler engelli)\n"
    "• Adres açma, yazı yazma, kısayol tuşları, kaydırma, bekleme\n"
    "• Parola/ödeme gibi hassas adımlar sana bırakılır\n"
    "• Tepsideki «A» simgesi: mavi = hazır, yeşil = çalışıyor\n"
    "• Telefon/site üzerinden gönderdiğin komutlar bu ajan tarafından alınır; canlı durum ve sonuçlar senkronlanır\n"
    "• Sesli Ajan: konuşarak veya yazarak sohbet edersin; yanıtlar sesli okunur\n"
    "• Geçmiş: yapılan tüm görevler")


def history_lines(limit=100):
    try:
        with open(ag.HISTORY_FILE, "r", encoding="utf-8") as f:
            rows = [json.loads(x) for x in f.read().splitlines()[-limit:] if x.strip()]
    except (OSError, ValueError):
        return []
    return ["%s · %s → %s (%s adım)" % (r.get("t", ""), r.get("goal", ""), r.get("outcome", ""), r.get("steps", 0)) for r in reversed(rows)]


AUTOSTART_NAME = "AETHRION Masaustu Ajani"
AUTOSTART_REG_PATH = r"Software\Microsoft\Windows\CurrentVersion\Run"


def autostart_command():
    """Build a per-user Windows logon command; no administrator rights required."""
    if os.name != "nt":
        raise RuntimeError("Otomatik başlatma şu anda yalnızca Windows'ta destekleniyor.")
    if getattr(sys, "frozen", False):
        exe = os.path.abspath(sys.executable)
        gui_exe = os.path.join(ag.HOME, "uygulama", "AETHRION-Masaustu-Uygulamasi-Windows.exe")
        if os.path.isfile(gui_exe):
            args = [os.path.abspath(gui_exe)]
        else:
            args = [exe]
            if "ajani" in os.path.basename(exe).lower():
                args.append("--uygulama")
    else:
        python_exe = sys.executable
        pythonw = os.path.join(os.path.dirname(python_exe), "pythonw.exe")
        if os.path.isfile(pythonw):
            python_exe = pythonw
        args = [python_exe, os.path.abspath(__file__)]
    args.append("--background")
    return subprocess.list2cmdline(args)


def autostart_enabled():
    if os.name != "nt":
        return False
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, AUTOSTART_REG_PATH) as key:
            value, _ = winreg.QueryValueEx(key, AUTOSTART_NAME)
            return bool(value)
    except (OSError, ImportError):
        return False


def set_autostart(enabled):
    if os.name != "nt":
        raise RuntimeError("Otomatik başlatma şu anda yalnızca Windows'ta destekleniyor.")
    import winreg
    key = winreg.CreateKey(winreg.HKEY_CURRENT_USER, AUTOSTART_REG_PATH)
    try:
        if enabled:
            winreg.SetValueEx(key, AUTOSTART_NAME, 0, winreg.REG_SZ, autostart_command())
        else:
            try:
                winreg.DeleteValue(key, AUTOSTART_NAME)
            except FileNotFoundError:
                pass
    finally:
        winreg.CloseKey(key)


class GuiReporter(ag.Reporter):
    def __init__(self, token, sink):
        ag.Reporter.__init__(self, token); self.sink = sink

    def add(self, typ, text, task=""):
        ag.Reporter.add(self, typ, text, task); self.sink("[%s] %s" % (typ, text))


class App(object):
    def __init__(self):
        self.root = tk.Tk(); self.root.title("AETHRION Masaüstü"); self.root.geometry("960x660"); self.root.configure(bg=BG)
        try:
            st = ttk.Style(); st.theme_use("clam")
            st.configure("TFrame", background=BG); st.configure("TLabel", background=BG, foreground=FG)
            st.configure("TButton", background=PANEL, foreground=FG, padding=6); st.map("TButton", background=[("active", ACC)])
            st.configure("TEntry", fieldbackground=PANEL, foreground=FG)
        except Exception:
            pass
        self.speaker = ag.Speaker(); self.chat = []; self.orb_state = "idle"; self.level = 0.0; self.listening = threading.Event(); self.conv = tk.BooleanVar(value=False); self.live_listen = tk.BooleanVar(value=False); self.mute = tk.BooleanVar(value=False)
        self.q = queue.Queue(); self.jobs = queue.Queue(); self.token = ""; self.rep = None; self.tray = None
        ag.INSTALLATION_ID = ag.get_installation_id(); ag.ASK_HOOK = self.ask
        ag.STATE["ui_mode"] = True
        self.top = ttk.Label(self.root, text="Başlıyor…", font=("Segoe UI", 11, "bold")); self.top.pack(anchor="w", padx=10, pady=8)
        self.body = ttk.Frame(self.root); self.body.pack(fill="both", expand=True, padx=10, pady=4)
        self.root.protocol("WM_DELETE_WINDOW", self.on_close)
        self.root.after(150, self.pump)
        threading.Thread(target=self.boot, daemon=True).start()

    # ---- thread'ler arası güvenli aktarım
    def ui(self, fn):
        self.q.put(fn)

    def pump(self):
        try:
            while True:
                self.q.get_nowait()()
        except queue.Empty:
            pass
        if ag.STATE["quit"]:
            self.root.destroy(); return
        self.root.after(150, self.pump)

    def say(self, text):
        def f():
            if hasattr(self, "log"):
                self.log.configure(state="normal"); self.log.insert("end", datetime.datetime.now().strftime("%H:%M:%S ") + text + "\n"); self.log.see("end"); self.log.configure(state="disabled")
        self.ui(f)

    # ---- izin penceresi (çalışan iş parçacığı bekler)
    def ask(self, question, allow_all=False, scope=None):
        box = {"v": "h"}; ev = threading.Event()
        def show():
            dlg = tk.Toplevel(self.root); dlg.title("İzin gerekli"); dlg.attributes("-topmost", True)
            dlg.geometry("680x300" if scope else "560x250")
            ttk.Label(dlg, text="Ajan izin istiyor", font=("Segoe UI", 12, "bold")).pack(pady=8)
            ttk.Label(dlg, text=question[:700], wraplength=620, justify="left").pack(padx=14, pady=4)
            if scope:
                ttk.Label(dlg, text="Kalıcı izin yalnızca bu işlem türüne uygulanır. Terminal komutları, güç işlemleri ve riskli adımlar her zaman ayrıca onay ister. Ekran izni, görüntülerin görev analizi için sunucuya gönderilmesine izin verir.",
                          wraplength=620, justify="left").pack(padx=14, pady=4)
            bar = ttk.Frame(dlg); bar.pack(pady=12)
            def pick(v):
                box["v"] = v; ev.set(); dlg.destroy()
            ttk.Button(bar, text="Evet", command=lambda: pick("e")).pack(side="left", padx=5)
            if allow_all:
                ttk.Button(bar, text="Bu görevde hepsine evet", command=lambda: pick("t")).pack(side="left", padx=5)
            if scope:
                ttk.Button(bar, text="Bu işlem türüne her zaman izin ver", command=lambda: pick("a")).pack(side="left", padx=5)
            ttk.Button(bar, text="Hayır", command=lambda: pick("h")).pack(side="left", padx=5)
            dlg.protocol("WM_DELETE_WINDOW", lambda: pick("h")); dlg.lift(); dlg.focus_force()
            self.root.deiconify()
        self.ui(show)
        ev.wait(ag.APPROVE_TIMEOUT)
        if not ev.is_set():
            self.say("(zaman aşımı → reddedildi)")
        if box["v"] == "a" and scope:
            cfg = ag.load_config()
            grants = set(cfg.get("always_allow", [])); grants.add(scope)
            cfg["always_allow"] = sorted(grants); ag.save_config(cfg)
            self.say("Kalıcı izin kaydedildi: " + scope)
        return box["v"]

    # ---- açılış: kayıtlı oturum yoksa kod + QR
    def boot(self):
        cfg = ag.load_config()
        if cfg:
            self.token = cfg["token"]; self.ui(lambda: self.main_view(cfg.get("name", ""))); return
        self.link_flow()

    def link_flow(self):
        while True:
            try:
                r = ag.call("aethrionDeskLinkStart", {"label": ("Masaüstü · " + platform.node())[:40], "platform": ag.plat()})
            except RuntimeError as e:
                self.ui(lambda m=str(e): self.top.configure(text="Bağlantı hatası: " + m)); time.sleep(5); continue
            self.ui(lambda r=r: self.link_view(r))
            end = time.time() + r.get("expiresIn", 600)
            while time.time() < end and not ag.STATE["quit"]:
                time.sleep(2)
                try:
                    p = ag.call("aethrionDeskLinkPoll", {"code": r["rawCode"], "secret": r["secret"]})
                except RuntimeError:
                    continue
                if p.get("status") == "approved":
                    self.token = p["token"]; ag.save_config({"token": self.token, "name": p.get("name", "")})
                    self.ui(lambda n=p.get("name", ""): self.main_view(n)); return
                if p.get("status") == "expired":
                    break
            if ag.STATE["quit"]:
                return

    def clear(self):
        for c in self.body.winfo_children():
            c.destroy()

    def link_view(self, r):
        self.clear(); self.top.configure(text="🔒 Oturum kapalı — hesabına bağla")
        ttk.Label(self.body, text="BAĞLANTI KODU", font=("Segoe UI", 10)).pack()
        ttk.Label(self.body, text=r["code"], font=("Consolas", 34, "bold")).pack(pady=6)
        try:
            import qrcode
            from PIL import ImageTk
            img = qrcode.make(r["url"]).convert("RGB").resize((230, 230)); self._qr = ImageTk.PhotoImage(img)
            ttk.Label(self.body, image=self._qr).pack(pady=6)
        except Exception:
            ttk.Label(self.body, text=r["url"]).pack(pady=6)
        ttk.Label(self.body, justify="center", text="Telefonunda aethrion.dev → Masaüstü → «QR oku» ile bu QR'ı okut\nveya «Kodu gir» alanına yukarıdaki kodu yaz. Kod 10 dakika geçerli.").pack()

    # ---- ana görünüm: sol menü + sayfalar
    def main_view(self, name):
        self.clear(); self.top.configure(text="✅ Bağlı" + ((" · " + name) if name else "") + " — telefon ve masaüstü komutları etkin")
        side = tk.Frame(self.body, bg=PANEL, width=190); side.pack(side="left", fill="y"); side.pack_propagate(False)
        tk.Label(side, text="AETHRION", bg=PANEL, fg="#75ddff", font=("Segoe UI", 15, "bold")).pack(pady=(16, 2))
        tk.Label(side, text="Masaüstü Ajanı", bg=PANEL, fg=MUTED).pack(pady=(0, 14))
        area = tk.Frame(self.body, bg=BG); area.pack(side="left", fill="both", expand=True, padx=(10, 0))
        self.pages = {}; self.menu_btns = {}
        def page(key, label, builder):
            f = tk.Frame(area, bg=BG); self.pages[key] = f; builder(f)
            b = tk.Button(side, text=label, anchor="w", bg=PANEL, fg=FG, activebackground=ACC, activeforeground="white", relief="flat", bd=0, padx=14, pady=10, font=("Segoe UI", 11), command=lambda: self.show(key))
            b.pack(fill="x", pady=2); self.menu_btns[key] = b
        page("voice", "🎙️  Sesli Ajan", self.build_voice); page("task", "🤖  Görev Ajanı", self.build_task)
        page("hist", "🕘  Geçmiş", self.build_hist); page("perms", "🔐  İzinler", self.build_permissions)
        page("feat", "✨  Özellikler", self.build_feat); page("acct", "👤  Hesap", self.build_acct)
        tk.Button(side, text="🚀  Pilot (ekranı izler)", anchor="w", bg=PANEL, fg=FG, activebackground=ACC, activeforeground="white", relief="flat", bd=0, padx=14, pady=10, font=("Segoe UI", 11), command=self.open_pilot).pack(fill="x", pady=2)
        self.show("voice")
        self.rep = GuiReporter(self.token, self.say)
        try:
            ag.start_live_sender(self.token, ag.Reporter(self.token))
        except Exception:
            pass
        self.rep.add("state", "Uygulama çevrimiçi · " + platform.node() + " · " + ag.plat())
        ag.STATE["text"] = "boşta"; self.tray = ag.start_tray(on_show=self.show_window)
        if "--background" in sys.argv and self.tray:
            self.root.after(1200, self.root.withdraw)
        threading.Thread(target=self.worker, daemon=True).start(); threading.Thread(target=self.beat, daemon=True).start()
        self.say("Hazır. Bir görev veya komut yaz.")
        self.chat_say("assistant", "Merhaba! Ben AETHRION sesli ajanın. Mikrofon düğmesine basıp konuşabilir ya da yazabilirsin.")
        self.animate()

    def open_pilot(self):
        """AETHRION Pilot: ekranı izleyip sesle/yazıyla iş yapan yüzen çubuk (kısayol: Ctrl+Alt+Boşluk)."""
        try:
            import aethrion_pilot as ap
            if getattr(self, "pilot_ui", None):
                self.pilot_ui.toggle(); return
            self.pilot_ui = ap.build_ui(ap.Settings(), self.token, parent=self.root, with_tray=False)
        except Exception as e:
            self.say("Pilot açılamadı: " + str(e)[:140])

    def show_window(self):
        self.ui(lambda: (self.root.deiconify(), self.root.lift(), self.root.focus_force()))

    def show(self, key):
        for k, f in self.pages.items():
            f.pack_forget()
        self.pages[key].pack(fill="both", expand=True)
        for k, b in self.menu_btns.items():
            b.configure(bg=ACC if k == key else PANEL)
        if key == "hist":
            self.load_hist()

    def build_task(self, t):
        self.log = scrolledtext.ScrolledText(t, height=18, state="disabled", font=("Consolas", 10), bg=PANEL, fg=FG, insertbackground=FG, relief="flat"); self.log.pack(fill="both", expand=True, padx=4, pady=4)
        row = ttk.Frame(t); row.pack(fill="x", padx=4, pady=4)
        self.entry = ttk.Entry(row); self.entry.pack(side="left", fill="x", expand=True); self.entry.bind("<Return>", lambda e: self.submit())
        ttk.Button(row, text="Gönder", command=self.submit).pack(side="left", padx=4)
        ttk.Button(row, text="Durdur", command=self.stop).pack(side="left")
        ttk.Label(t, text="Görev yaz veya telefondan komut gönder. İlk izinleri bir kez verebilir, işlem türüne göre kalıcılaştırabilir ve İzinler bölümünden geri alabilirsin. Terminal komutları ve hassas işlemler ayrıca onay ister.").pack(anchor="w", padx=4)

    def build_hist(self, t):
        self.hist = scrolledtext.ScrolledText(t, state="disabled", bg=PANEL, fg=FG, relief="flat"); self.hist.pack(fill="both", expand=True, padx=4, pady=4)
        ttk.Button(t, text="Yenile", command=self.load_hist).pack(pady=4)

    def build_permissions(self, t):
        box = ttk.Frame(t); box.pack(fill="x", padx=10, pady=(10, 0))
        self.v_remote = tk.BooleanVar(value=ag.remote_approve_enabled()); self.v_live = tk.BooleanVar(value=ag.live_view_enabled())
        tk.Checkbutton(box, text="Telefondan onay ver: uzaktayken görev onaylarını telefondan «evet/hayır» ile verebileyim (terminal komutları yine yalnızca burada onaylanır)", variable=self.v_remote, command=lambda: ag.set_remote_approve(self.v_remote.get()), bg=BG, fg=FG, selectcolor=PANEL, activebackground=BG, activeforeground=FG, wraplength=700, justify="left").pack(anchor="w", pady=2)
        tk.Checkbutton(box, text="Canlı ekran: telefondan «Canlı ekran» açtığımda bu bilgisayarın ekranı yalnızca o sürece telefonumda izlenebilsin", variable=self.v_live, command=lambda: ag.set_live_view(self.v_live.get()), bg=BG, fg=FG, selectcolor=PANEL, activebackground=BG, activeforeground=FG, wraplength=700, justify="left").pack(anchor="w", pady=2)
        ttk.Label(t, text="KALICI İZİNLER", font=("Segoe UI", 12, "bold")).pack(anchor="w", padx=10, pady=(12, 4))
        ttk.Label(t, text="Burada yalnızca bu bilgisayarda açıkça verdiğin işlem türü izinleri listelenir. İstediğin an geri alabilirsin. Terminal komutları ve riskli işlemler kalıcı izne alınmaz.",
                  wraplength=680, justify="left").pack(anchor="w", padx=10, pady=4)
        self.permission_list = tk.Listbox(t, height=12, bg=PANEL, fg=FG, selectbackground=ACC,
                                          relief="flat", font=("Segoe UI", 10), activestyle="none")
        self.permission_list.pack(fill="both", expand=True, padx=10, pady=8)
        row = ttk.Frame(t); row.pack(fill="x", padx=10, pady=8)
        ttk.Button(row, text="Seçili izni geri al", command=self.revoke_selected_permission).pack(side="left", padx=4)
        ttk.Button(row, text="Tüm izinleri geri al", command=self.revoke_all_permissions).pack(side="left", padx=4)
        ttk.Button(row, text="Yenile", command=self.refresh_permissions).pack(side="right", padx=4)
        self.refresh_permissions()

    def refresh_permissions(self):
        if not hasattr(self, "permission_list"):
            return
        self.permission_list.delete(0, "end")
        grants = sorted(set(ag.load_config().get("always_allow", [])) & ag.ALWAYS_ALLOW_SCOPES)
        labels = {
            "goal:screen_access": "Görev ajanı: ekran görüntüsünü analiz için paylaşma",
            "goal:click": "Görev ajanı: fareyle tıklama",
            "goal:double_click": "Görev ajanı: çift tıklama",
            "goal:right_click": "Görev ajanı: sağ tıklama",
            "goal:type": "Görev ajanı: metin yazma",
            "goal:key": "Görev ajanı: izinli klavye kısayolları",
            "goal:scroll": "Görev ajanı: ekran kaydırma",
            "goal:hscroll": "Görev ajanı: yatay kaydırma",
            "goal:triple_click": "Görev ajanı: üç kez tıklama",
            "goal:middle_click": "Görev ajanı: orta tuşla tıklama",
            "goal:move": "Görev ajanı: fareyi üzerine getirme",
            "goal:drag": "Görev ajanı: sürükle-bırak",
            "goal:open_url": "Görev ajanı: web adresi açma",
            "goal:wait": "Görev ajanı: bekleme adımı",
            "remote:ac": "Telefon komutu: web adresi açma",
            "remote:uygulama": "Telefon komutu: izinli uygulama açma",
            "remote:ekran": "Telefon komutu: ekran görüntüsü alma",
            "remote:baslat": "Telefon komutu: kurulu program başlatma",
            "remote:dosya": "Telefon komutu: ana klasördeki dosyayı açma",
            "remote:yaz": "Telefon komutu: klavyeyle metin yazma",
            "remote:tus": "Telefon komutu: izinli klavye kısayolu",
            "remote:tikla": "Telefon komutu: ekranda tıklama",
            "remote:eposta": "Telefon komutu: e-posta taslağı açma",
            "remote:takvim": "Telefon komutu: takvim dosyası oluşturma",
            "remote:dosyalar": "Telefon komutu: AETHRION klasör içeriğini listeleme",
        }
        self.permission_scopes = grants
        for scope in grants:
            self.permission_list.insert("end", labels.get(scope, scope))
        if not grants:
            self.permission_list.insert("end", "Kalıcı izin yok.")

    def revoke_selected_permission(self):
        selection = self.permission_list.curselection()
        if not selection:
            return
        if not getattr(self, "permission_scopes", []):
            return
        index = selection[0]
        if index >= len(self.permission_scopes):
            return
        scope = self.permission_scopes[index]
        ag.revoke_always(scope)
        self.refresh_permissions()
        self.say("Kalıcı izin geri alındı: " + scope)

    def revoke_all_permissions(self):
        ag.revoke_all_always()
        self.refresh_permissions()
        self.say("Tüm kalıcı izinler geri alındı.")

    def build_feat(self, t):
        ttk.Label(t, text=FEATURES, justify="left", wraplength=640).pack(anchor="w", padx=14, pady=14)

    def build_acct(self, t):
        ttk.Label(t, text="Bu bilgisayar hesabına bağlı.").pack(pady=14)
        if os.name == "nt":
            self.autostart_label = ttk.Label(t, text="")
            self.autostart_label.pack(pady=(10, 4))
            self.autostart_button = ttk.Button(t, text="", command=self.toggle_autostart)
            self.autostart_button.pack(pady=4)
            self.refresh_autostart()
            ttk.Label(t, text="Açık olduğunda AETHRION, Windows kullanıcı hesabında oturum açılınca arka planda başlar. Bilgisayarın güç düğmesine basmadan açılmasını sağlamaz.", wraplength=620, justify="left").pack(padx=16, pady=8)
        else:
            ttk.Label(t, text="Otomatik başlatma ayarı şu anda Windows sürümünde sunuluyor.").pack(pady=8)
        link = ttk.LabelFrame(t, text="Telefon ve JARVIS"); link.pack(fill="x", padx=16, pady=8)
        ttk.Label(link, text="Telefondan yönet, canlı ekranı izle, «Hey Aethrion» de ve ekranda nereye dokunacağını göster; JARVIS ekranı sitedeki aynı hesapla çalışır.", wraplength=620, justify="left").pack(padx=8, pady=4)
        row = ttk.Frame(link); row.pack(pady=4)
        ttk.Button(row, text="📱 Telefon kumandasını aç", command=lambda: self.open_site("https://aethrion.dev/kumanda.html")).pack(side="left", padx=4)
        ttk.Button(row, text="🎛 JARVIS ekranını aç", command=lambda: self.open_site("https://aethrion.dev/aethrion-assistant.html")).pack(side="left", padx=4)
        ttk.Button(t, text="Oturumu kapat / yeniden bağla", command=self.relink).pack(pady=8)

    def refresh_autostart(self):
        enabled = autostart_enabled()
        self.autostart_label.configure(text="Windows oturum açılışında: " + ("Etkin" if enabled else "Kapalı"))
        self.autostart_button.configure(text="Otomatik başlatmayı kapat" if enabled else "Windows ile otomatik başlat")

    def toggle_autostart(self):
        try:
            set_autostart(not autostart_enabled())
            self.refresh_autostart()
            self.say("Windows otomatik başlatma ayarı güncellendi.")
        except Exception as exc:
            self.say("Otomatik başlatma ayarlanamadı: " + str(exc)[:180])

    # ---- Sesli ajan sohbeti
    def build_voice(self, t):
        self.orb = tk.Canvas(t, width=240, height=190, bg=BG, highlightthickness=0); self.orb.pack(pady=(8, 0))
        self.vstate = tk.Label(t, text="Hazır", bg=BG, fg="#75ddff", font=("Segoe UI", 12, "bold")); self.vstate.pack()
        self.cv = scrolledtext.ScrolledText(t, height=11, state="disabled", wrap="word", font=("Segoe UI", 11), bg=PANEL, fg=FG, relief="flat", padx=10, pady=8)
        self.cv.tag_configure("u", foreground="#9fd0ff", justify="right", spacing3=8); self.cv.tag_configure("a", foreground="#e8f1ff", spacing3=8); self.cv.tag_configure("sys", foreground=MUTED, spacing3=6)
        self.cv.pack(fill="both", expand=True, padx=6, pady=6)
        row = ttk.Frame(t); row.pack(fill="x", padx=6, pady=4)
        self.mic = tk.Button(row, text="🎤 Konuş", bg=ACC, fg="white", activebackground="#3d86ff", relief="flat", padx=16, pady=8, font=("Segoe UI", 11, "bold"), command=self.toggle_mic); self.mic.pack(side="left")
        self.vin = ttk.Entry(row); self.vin.pack(side="left", fill="x", expand=True, padx=8); self.vin.bind("<Return>", lambda e: self.chat_text())
        ttk.Button(row, text="Gönder", command=self.chat_text).pack(side="left")
        opt = ttk.Frame(t); opt.pack(fill="x", padx=6, pady=(0, 6))
        tk.Checkbutton(opt, text="Canlı dinleme (hep açık: konuşunca yanıtlar, susunca bekler)", variable=self.live_listen, bg=BG, fg=FG, selectcolor=PANEL, activebackground=BG, activeforeground=FG).pack(side="left", padx=(0, 12))
        tk.Checkbutton(opt, text="Sürekli sohbet (yanıttan sonra yeniden dinle)", variable=self.conv, bg=BG, fg=FG, selectcolor=PANEL, activebackground=BG, activeforeground=FG).pack(side="left")
        tk.Checkbutton(opt, text="Sesi kapat", variable=self.mute, command=lambda: self.speaker.stop(), bg=BG, fg=FG, selectcolor=PANEL, activebackground=BG, activeforeground=FG).pack(side="left", padx=12)
        ttk.Button(opt, text="Sohbeti temizle", command=self.chat_clear).pack(side="right")

    def chat_say(self, who, text):
        def f():
            if not hasattr(self, "cv"):
                return
            self.cv.configure(state="normal")
            self.cv.insert("end", ("Sen:  " if who == "user" else "AETHRION:  " if who == "assistant" else "") + text + "\n", {"user": "u", "assistant": "a"}.get(who, "sys")); self.cv.see("end"); self.cv.configure(state="disabled")
        self.ui(f)

    def chat_clear(self):
        self.chat = []; self.speaker.stop()
        self.cv.configure(state="normal"); self.cv.delete("1.0", "end"); self.cv.configure(state="disabled")

    def set_state(self, st, label):
        self.orb_state = st; self.ui(lambda: self.vstate.configure(text=label))

    def animate(self):
        if ag.STATE["quit"] or not hasattr(self, "orb") or not self.orb.winfo_exists():
            return
        t = time.time(); st = self.orb_state
        base = {"idle": 42, "listen": 48, "think": 46, "speak": 50}.get(st, 42)
        amp = {"idle": 3, "listen": 6 + min(26, self.level / 140), "think": 7, "speak": 12}.get(st, 3)
        col = {"idle": "#2c64d8", "listen": "#17c48a", "think": "#e2be5b", "speak": "#75ddff"}.get(st, "#2c64d8")
        self.orb.delete("all")
        for i in range(4, 0, -1):
            r = base + amp * math.sin(t * (2 + i * 0.6)) + i * 11
            self.orb.create_oval(120 - r, 95 - r, 120 + r, 95 + r, outline=col, width=1)
        r = base + amp * math.sin(t * 3); self.orb.create_oval(120 - r, 95 - r, 120 + r, 95 + r, fill=col, outline="")
        self.orb.create_text(120, 95, text="A", fill="white", font=("Segoe UI", 30, "bold"))
        self.root.after(60, self.animate)

    def toggle_mic(self):
        if self.listening.is_set():
            self.listening.clear(); return
        self.speaker.stop(); self.listening.set()
        self.ui(lambda: self.mic.configure(text="⏹ Bitir", bg="#a8344a"))
        threading.Thread(target=self.voice_turn, daemon=True).start()

    def chat_text(self):
        t = self.vin.get().strip()
        if t:
            self.vin.delete(0, "end"); self.speaker.stop(); threading.Thread(target=self.exchange, args=(t, ""), daemon=True).start()

    def voice_turn(self):
        try:
            while self.listening.is_set() and not ag.STATE["quit"]:
                live = self.live_listen.get()
                while live and self.speaker.speaking and self.listening.is_set():
                    time.sleep(0.2)  # kendi sesini dinleme (yankı)
                self.set_state("listen", "Dinliyorum…")
                stop = threading.Event()
                def watch():
                    while self.listening.is_set() and not stop.is_set():
                        time.sleep(0.1)
                    stop.set()
                threading.Thread(target=watch, daemon=True).start()
                wav = ag.record_voice(stop, level_cb=lambda v: setattr(self, "level", v), wait_forever=live); stop.set(); self.level = 0
                if not wav:
                    if live and self.listening.is_set():
                        continue
                    self.set_state("idle", "Ses algılanmadı"); break
                self.exchange("", wav)
                if not (self.conv.get() or live):
                    break
        except RuntimeError as e:
            self.chat_say("sys", str(e))
        finally:
            self.listening.clear(); self.set_state("idle", "Hazır"); self.ui(lambda: self.mic.configure(text="🎤 Konuş", bg=ACC))

    def exchange(self, text, wav):
        try:
            self.set_state("think", "Düşünüyor…")
            r = ag.call("aethrionDeskChat", {"token": self.token, "text": text, "audio": wav, "history": self.chat[-10:]})
            heard, reply = (r.get("heard") or text or "").strip(), (r.get("reply") or "").strip()
            if heard:
                self.chat_say("user", heard); self.chat.append({"role": "user", "text": heard})
            self.chat_say("assistant", reply); self.chat.append({"role": "assistant", "text": reply})
            if not self.mute.get():
                self.set_state("speak", "Konuşuyor…"); self.speaker.say(reply)
        except RuntimeError as e:
            if "OTURUM_KAPALI" in str(e):
                self.session_lost()
            else:
                self.chat_say("sys", "⚠️ " + str(e)[:200]); self.listening.clear()
        finally:
            self.set_state("idle", "Hazır")

    def load_hist(self):
        self.hist.configure(state="normal"); self.hist.delete("1.0", "end"); self.hist.insert("end", "\n".join(history_lines()) or "Henüz görev yok."); self.hist.configure(state="disabled")

    def submit(self):
        t = self.entry.get().strip()
        if t:
            self.entry.delete(0, "end"); self.say("➜ " + t); self.jobs.put(t)

    def stop(self):
        ag.STATE["stop"] = True; self.say("Durdurma istendi.")

    def open_site(self, url):
        try:
            import webbrowser
            webbrowser.open(url)
        except Exception as e:
            self.say("Tarayıcı açılamadı: " + str(e)[:120])

    def relink(self):
        ag.clear_config(); self.token = ""; self.clear(); ag.STATE["stop"] = True; self.listening.clear(); self.speaker.stop()
        threading.Thread(target=self.link_flow, daemon=True).start()

    def session_lost(self):
        if not self.token:
            return
        ag.clear_config(); self.token = ""; self.say("🔒 Oturum kapalı."); self.ui(self.clear)
        threading.Thread(target=self.link_flow, daemon=True).start()

    def worker(self):
        while not ag.STATE["quit"]:
            try:
                t = self.jobs.get(timeout=1)
            except queue.Empty:
                continue
            try:
                # Remote jobs are (kind, command) tuples; inspect them before string parsing.
                if isinstance(t, tuple) and len(t) == 2 and t[0] == "remote":
                    stop = ag.handle_command(t[1], self.token, self.rep)
                    if stop:
                        ag.STATE["quit"] = True
                    reply = "Telefondan gelen komut işlendi."
                else:
                    parts = str(t).split(None, 1); first = parts[0].lower() if parts else ""
                    if first in ("cmd", "komut"):
                        reply = ag.run_shell_command(parts[1] if len(parts) > 1 else "", self.rep, "app")
                    elif first in ag.READ_ONLY:
                        reply = ag.run_command(str(t))[0]
                    else:
                        reply = ag.run_goal(str(t), self.token, self.rep, "app")
                self.say("✔ " + str(reply)[:1500]); self.rep.add("ok", str(reply), "app")
                self.ui(self.load_hist)
            except RuntimeError as e:
                if "OTURUM_KAPALI" in str(e):
                    self.session_lost(); return
                self.say("⚠️ " + str(e)[:300])
            except Exception as e:
                self.say("⚠️ Beklenmeyen hata: " + str(e)[:300])
            try:
                self.rep.flush()
            except RuntimeError as e:
                if "OTURUM_KAPALI" in str(e):
                    self.session_lost(); return
                self.say("⚠️ Canlı durum gönderilemedi; bağlantı gelince yeniden denenecek: " + str(e)[:180])

    def beat(self):
        failures = 0
        while not ag.STATE["quit"] and self.token:
            try:
                pulled = ag.call("aethrionDeskPull", {"token": self.token, "state": ag.STATE["text"], "platform": ag.plat(), "listen": True}, timeout=20)
                failures = 0
                for command in (pulled or {}).get("commands", []):
                    self.jobs.put(("remote", command))
                try:
                    self.rep.flush()
                except RuntimeError as e:
                    if "OTURUM_KAPALI" in str(e):
                        self.session_lost(); return
                    self.say("⚠️ Canlı rapor geçici olarak gönderilemedi: " + str(e)[:140])
            except RuntimeError as e:
                if "OTURUM_KAPALI" in str(e):
                    self.session_lost(); return
                failures += 1
                if failures == 1 or failures % 4 == 0:
                    self.say("⚠️ Bağlantı geçici olarak kesildi; otomatik yeniden denenecek. " + str(e)[:140])
            except Exception as e:
                failures += 1
                self.say("⚠️ Beklenmeyen bağlantı hatası; yeniden denenecek: " + str(e)[:140])
            time.sleep(min(20, 2 * max(1, failures)))

    def on_close(self):
        if self.tray:
            self.root.withdraw()
        else:
            ag.STATE["quit"] = True

    def run(self):
        self.root.mainloop()


if __name__ == "__main__":
    App().run()
