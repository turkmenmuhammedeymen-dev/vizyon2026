"""AETHRION Masaüstü Uygulaması — pencereli ajan. Komutlar BU uygulamadan verilir (siteden kontrol yok);
site yalnızca canlı akışı izler. Her komut/ekran adımı için izin penceresi açılır."""
import datetime, json, os, platform, queue, sys, threading, time
import tkinter as tk
from tkinter import ttk, scrolledtext

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aethrion_agent as ag

FEATURES = (
    "• Görev ver: ajan ekranını görüp fare/klavyeyi kullanarak yapar (her adım izne bağlı)\n"
    "• «cmd <komut>» ile terminal komutu çalıştır (her komut izne bağlı, tehlikeliler engelli)\n"
    "• Adres açma, yazı yazma, kısayol tuşları, kaydırma, bekleme\n"
    "• Parola/ödeme gibi hassas adımlar sana bırakılır\n"
    "• Tepsideki «A» simgesi: mavi = hazır, yeşil = çalışıyor\n"
    "• Siteye giriş yapınca Masaüstü sekmesinde ajanın yaptıklarını canlı izlersin (yalnızca izleme)\n"
    "• Geçmiş sekmesi: yapılan tüm görevler")


def history_lines(limit=100):
    try:
        with open(ag.HISTORY_FILE, "r", encoding="utf-8") as f:
            rows = [json.loads(x) for x in f.read().splitlines()[-limit:] if x.strip()]
    except (OSError, ValueError):
        return []
    return ["%s · %s → %s (%s adım)" % (r.get("t", ""), r.get("goal", ""), r.get("outcome", ""), r.get("steps", 0)) for r in reversed(rows)]


class GuiReporter(ag.Reporter):
    def __init__(self, token, sink):
        ag.Reporter.__init__(self, token); self.sink = sink

    def add(self, typ, text, task=""):
        ag.Reporter.add(self, typ, text, task); self.sink("[%s] %s" % (typ, text))


class App(object):
    def __init__(self):
        self.root = tk.Tk(); self.root.title("AETHRION Masaüstü"); self.root.geometry("760x560")
        self.q = queue.Queue(); self.jobs = queue.Queue(); self.token = ""; self.rep = None; self.tray = None
        ag.INSTALLATION_ID = ag.get_installation_id(); ag.ASK_HOOK = self.ask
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
    def ask(self, question, allow_all=False):
        box = {"v": "h"}; ev = threading.Event()
        def show():
            dlg = tk.Toplevel(self.root); dlg.title("İzin gerekli"); dlg.attributes("-topmost", True); dlg.geometry("520x240")
            ttk.Label(dlg, text="Ajan izin istiyor", font=("Segoe UI", 12, "bold")).pack(pady=8)
            ttk.Label(dlg, text=question[:700], wraplength=480, justify="left").pack(padx=14, pady=4)
            bar = ttk.Frame(dlg); bar.pack(pady=12)
            def pick(v):
                box["v"] = v; ev.set(); dlg.destroy()
            ttk.Button(bar, text="Evet", command=lambda: pick("e")).pack(side="left", padx=6)
            if allow_all:
                ttk.Button(bar, text="Bu görevde hepsine evet", command=lambda: pick("t")).pack(side="left", padx=6)
            ttk.Button(bar, text="Hayır", command=lambda: pick("h")).pack(side="left", padx=6)
            dlg.protocol("WM_DELETE_WINDOW", lambda: pick("h")); dlg.lift(); dlg.focus_force()
            self.root.deiconify()
        self.ui(show)
        ev.wait(ag.APPROVE_TIMEOUT)
        if not ev.is_set():
            self.say("(zaman aşımı → reddedildi)")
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

    # ---- ana görünüm
    def main_view(self, name):
        self.clear(); self.top.configure(text="✅ Bağlı" + ((" · " + name) if name else "") + " — komutlar bu uygulamadan verilir")
        nb = ttk.Notebook(self.body); nb.pack(fill="both", expand=True)
        t1, t2, t3, t4 = [ttk.Frame(nb) for _ in range(4)]
        nb.add(t1, text="Ajan"); nb.add(t2, text="Geçmiş"); nb.add(t3, text="Özellikler"); nb.add(t4, text="Hesap")
        self.log = scrolledtext.ScrolledText(t1, height=18, state="disabled", font=("Consolas", 10)); self.log.pack(fill="both", expand=True, padx=4, pady=4)
        row = ttk.Frame(t1); row.pack(fill="x", padx=4, pady=4)
        self.entry = ttk.Entry(row); self.entry.pack(side="left", fill="x", expand=True); self.entry.bind("<Return>", lambda e: self.submit())
        ttk.Button(row, text="Gönder", command=self.submit).pack(side="left", padx=4)
        ttk.Button(row, text="🎤", width=3, command=self.voice).pack(side="left")
        ttk.Button(row, text="Durdur", command=self.stop).pack(side="left", padx=4)
        ttk.Label(t1, text="Görev yaz (ör. «Chrome'u aç, hava durumuna bak») ya da «cmd dir». Her adım için izin sorulur.").pack(anchor="w", padx=4)
        self.hist = scrolledtext.ScrolledText(t2, state="disabled"); self.hist.pack(fill="both", expand=True)
        ttk.Button(t2, text="Yenile", command=self.load_hist).pack(); self.load_hist()
        ttk.Label(t3, text=FEATURES, justify="left", wraplength=700).pack(anchor="w", padx=10, pady=10)
        ttk.Label(t4, text="Bu bilgisayar hesabına bağlı.").pack(pady=10)
        ttk.Button(t4, text="Oturumu kapat / yeniden bağla", command=self.relink).pack()
        self.rep = GuiReporter(self.token, self.say)
        self.rep.add("state", "Uygulama çevrimiçi · " + platform.node() + " · " + ag.plat())
        ag.STATE["text"] = "boşta"; self.tray = ag.start_tray()
        threading.Thread(target=self.worker, daemon=True).start(); threading.Thread(target=self.beat, daemon=True).start()
        self.say("Hazır. Bir görev veya komut yaz.")

    def load_hist(self):
        self.hist.configure(state="normal"); self.hist.delete("1.0", "end"); self.hist.insert("end", "\n".join(history_lines()) or "Henüz görev yok."); self.hist.configure(state="disabled")

    def submit(self):
        t = self.entry.get().strip()
        if t:
            self.entry.delete(0, "end"); self.say("➜ " + t); self.jobs.put(t)

    def stop(self):
        ag.STATE["stop"] = True; self.say("Durdurma istendi.")

    def voice(self):
        try:
            import speech_recognition as sr
        except Exception:
            self.say("Sesli komut bileşeni yok. Windows'ta Win+H ile sesle yazdırıp Enter'a basabilirsin."); return
        def go():
            try:
                rr = sr.Recognizer()
                with sr.Microphone() as src:
                    self.say("Dinleniyor…"); a = rr.listen(src, timeout=6, phrase_time_limit=12)
                text = rr.recognize_google(a, language="tr-TR"); self.ui(lambda: (self.entry.delete(0, "end"), self.entry.insert(0, text)))
            except Exception as e:
                self.say("Ses alınamadı: " + str(e)[:80])
        threading.Thread(target=go, daemon=True).start()

    def relink(self):
        ag.clear_config(); self.token = ""; self.clear(); ag.STATE["stop"] = True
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
                parts = t.split(None, 1); first = parts[0].lower() if parts else ""
                if first in ("cmd", "komut"):
                    reply = ag.run_shell_command(parts[1] if len(parts) > 1 else "", self.rep, "app")
                elif first in ag.READ_ONLY:
                    reply = ag.run_command(t)[0]
                else:
                    reply = ag.run_goal(t, self.token, self.rep, "app")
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
            except RuntimeError:
                self.session_lost(); return

    def beat(self):
        while not ag.STATE["quit"] and self.token:
            try:
                ag.call("aethrionDeskPull", {"token": self.token, "state": ag.STATE["text"], "platform": ag.plat(), "listen": False})
                self.rep.flush()
            except RuntimeError as e:
                if "OTURUM_KAPALI" in str(e):
                    self.session_lost(); return
            time.sleep(8)

    def on_close(self):
        if self.tray:
            self.root.withdraw()
        else:
            ag.STATE["quit"] = True

    def run(self):
        self.root.mainloop()


if __name__ == "__main__":
    App().run()
