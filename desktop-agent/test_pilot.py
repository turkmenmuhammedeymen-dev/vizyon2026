import os, sys, tempfile, threading, unittest
from unittest import mock
sys.path.insert(0, os.path.dirname(__file__))
import aethrion_pilot as P
import aethrion_agent as A


class RiskTests(unittest.TestCase):
    def test_komut_ve_tehlikeli_tus_yuksek(self):
        self.assertEqual(P.classify_risk({"type": "run", "command": "ls"})[0], "high")
        self.assertEqual(P.classify_risk({"type": "key", "keys": "alt+F4"})[0], "high")
        self.assertEqual(P.classify_risk({"type": "key", "keys": "Delete"})[0], "high")

    def test_odeme_adresi_ve_gonder_yuksek(self):
        self.assertEqual(P.classify_risk({"type": "open_url", "url": "https://www.paypal.com/x"})[0], "high")
        self.assertEqual(P.classify_risk({"type": "click", "x": 1, "y": 2}, "Gönder düğmesine basıyorum")[0], "high")
        self.assertEqual(P.classify_risk({"type": "click", "x": 1, "y": 2}, "Siparişi onayla butonu")[0], "high")
        self.assertEqual(P.classify_risk({"type": "click", "x": 1, "y": 2}, "Sil'e tıklıyorum")[0], "high")

    def test_siradan_adim_dusuk(self):
        self.assertEqual(P.classify_risk({"type": "click", "x": 1, "y": 2}, "Arama kutusuna tıklıyorum")[0], "low")
        self.assertEqual(P.classify_risk({"type": "scroll", "dy": -3}, "Sayfayı kaydır")[0], "low")
        self.assertEqual(P.classify_risk({"type": "open_url", "url": "https://www.youtube.com"})[0], "low")
        self.assertEqual(P.classify_risk({"type": "click", "x": 1, "y": 2}, "Kodu kopyala")[0], "low")


class HotkeyTests(unittest.TestCase):
    def mk(self):
        self.t = [100.0]
        return P.HotkeyTracker("ctrl+alt+space", clock=lambda: self.t[0])

    def test_basili_tut_konus(self):
        h = self.mk()
        self.assertEqual(h.feed("press", "Key.ctrl_l"), []); self.assertEqual(h.feed("press", "alt_l"), [])
        self.assertEqual(h.feed("press", "space"), ["hold_start"])
        self.t[0] += 1.2
        self.assertEqual(h.feed("release", "space"), ["hold_end"])

    def test_kisa_basis_tap(self):
        h = self.mk(); h.feed("press", "ctrl"); h.feed("press", "alt"); h.feed("press", "space")
        self.t[0] += 0.1
        self.assertEqual(h.feed("release", "space"), ["tap"])

    def test_cift_esc(self):
        h = self.mk()
        self.assertEqual(h.feed("press", "esc"), []); h.feed("release", "esc"); self.t[0] += 0.3
        self.assertEqual(h.feed("press", "Key.esc"), ["double_esc"])

    def test_yavas_esc_cift_sayilmaz(self):
        h = self.mk(); h.feed("press", "esc"); h.feed("release", "esc"); self.t[0] += 2
        self.assertEqual(h.feed("press", "esc"), [])

    def test_eksik_tus_baslatmaz(self):
        h = self.mk(); h.feed("press", "ctrl")
        self.assertEqual(h.feed("press", "space"), [])


class LoopTests(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp(); A.HOME = self.d
        self.settings = P.Settings(os.path.join(self.d, "pilot.json"))
        self.logs = []; self.done = []
        self.shot = ("imgA", 100, 100, 100, 100)
        p = mock.patch.multiple(A, capture_screen=lambda: self.shot, log_history=lambda *a, **k: None,
                                scale_point=lambda x, y, *r: (x, y))
        p.start(); self.addCleanup(p.stop)
        A.STATE["stop"] = False; A.STATE["quit"] = False
        t = mock.patch.object(P.time, "sleep"); t.start(); self.addCleanup(t.stop)

    def pilot(self, gate):
        return P.Pilot("tok", self.settings, gate, log=lambda k, t: self.logs.append((k, t)), live=False)

    def test_adimlar_sirayla_ve_done(self):
        acts = iter([{"action": {"type": "click", "x": 5, "y": 6}, "thought": "Arama kutusu"}, {"action": {"type": "done", "message": "bitti"}}])
        did = []
        with mock.patch.object(A, "call", side_effect=lambda *a, **k: next(acts)), mock.patch.object(A, "do_action", side_effect=lambda *a: did.append(a[0]["type"]) or "ok"):
            out = self.pilot(lambda *a: "yes").run("x aç")
        self.assertEqual(out, "bitti"); self.assertEqual(did, ["click"])

    def test_riskli_adim_reddedilince_calismaz(self):
        seen = []
        def gate(line, thought, risk, why, explicit):
            seen.append((risk, explicit)); return "no"
        acts = iter([{"action": {"type": "click", "x": 1, "y": 1}, "thought": "Gönder düğmesi"}])
        with mock.patch.object(A, "call", side_effect=lambda *a, **k: next(acts)), mock.patch.object(A, "do_action") as da:
            out = self.pilot(gate).run("mesaj")
        da.assert_not_called(); self.assertEqual(out, "İptal edildi."); self.assertEqual(seen, [("high", True)])

    def test_her_adimda_sor_modu_acik_onay_ister(self):
        self.settings["mode"] = "her-adim"; seen = []
        def gate(line, thought, risk, why, explicit):
            seen.append(explicit); return "yes"
        acts = iter([{"action": {"type": "scroll", "dy": 1}}, {"action": {"type": "done", "message": "ok"}}])
        with mock.patch.object(A, "call", side_effect=lambda *a, **k: next(acts)), mock.patch.object(A, "do_action", return_value="k"):
            self.pilot(gate).run("kaydır")
        self.assertEqual(seen, [True])

    def test_durdur(self):
        p = self.pilot(lambda *a: "yes"); p.stop()
        # run() temizler; durdurmayı döngü ortasında simüle et
        calls = []
        def call(*a, **k):
            calls.append(1); p.stop(); return {"action": {"type": "scroll", "dy": 1}}
        with mock.patch.object(A, "call", side_effect=call), mock.patch.object(A, "do_action") as da:
            out = p.run("x")
        da.assert_not_called(); self.assertEqual(out, "İptal edildi.")

    def test_ekran_oturunca_bekleme_biter(self):
        p = self.pilot(lambda *a: "yes"); seq = iter([("imgA", 1, 1, 1, 1), ("imgB", 1, 1, 1, 1)])
        with mock.patch.object(A, "capture_screen", side_effect=lambda: next(seq)):
            r = p.settle(P.screen_sig("imgA"))
        self.assertEqual(r[0], "imgB")

    def test_baglanti_hatasi(self):
        with mock.patch.object(A, "call", side_effect=RuntimeError("ağ yok")):
            out = self.pilot(lambda *a: "yes").run("x")
        self.assertIn("Bağlantı sorunu", out)


class SettingsTests(unittest.TestCase):
    def test_kalici_ve_gecersizi_yok_sayar(self):
        d = tempfile.mkdtemp(); path = os.path.join(d, "p.json")
        s = P.Settings(path); s["consent"] = True; s["mode"] = "her-adim"
        s2 = P.Settings(path)
        self.assertTrue(s2["consent"]); self.assertEqual(s2["mode"], "her-adim")
        open(path, "w").write('{"mode":"hepsini-onayla","hotkey":5}')
        s3 = P.Settings(path); self.assertEqual(s3["mode"], "gozetimli"); self.assertEqual(s3["hotkey"], "ctrl+alt+space")

    def test_izin_yardimi(self):
        self.assertIn(":", P.permission_help())


class UiBuildTests(unittest.TestCase):
    """tkinter yerine sahte modülle arayüz kurulumunu (isim/akış hataları) dener; gerçek pencere açılmaz."""
    def test_arayuz_kurulur_ve_kapi_calisir(self):
        fake = mock.MagicMock(); ttk = mock.MagicMock()
        fake.ttk = ttk
        fake.Tk.return_value.winfo_screenwidth.return_value = 1920
        fake.Tk.return_value.winfo_screenheight.return_value = 1080
        with mock.patch.dict(sys.modules, {"tkinter": fake, "tkinter.ttk": ttk, "tkinter.messagebox": mock.MagicMock()}), \
             mock.patch.object(P, "start_hotkeys", return_value=None), mock.patch.object(A, "start_tray", return_value=None):
            d = tempfile.mkdtemp(); A.HOME = d
            ui = P.build_ui(P.Settings(os.path.join(d, "p.json")), "tok")
            self.assertTrue(hasattr(ui, "pilot") and callable(ui.on_hotkey))
            ui.on_hotkey("double_esc")
            self.assertTrue(ui.pilot.stopped())
            ui.pilot.stop_event.clear(); A.STATE["stop"] = False
            # riskli olmayan adım iptal penceresi sonunda kendiliğinden devam eder
            with mock.patch.object(P, "CANCEL_WINDOW", 0.2):
                self.assertEqual(ui.pilot.gate("scroll", "", "low", "", False), "yes")


class ShowModeTests(unittest.TestCase):
    def setUp(self):
        d = tempfile.mkdtemp(); A.HOME = d
        self.st = P.Settings(os.path.join(d, "p.json")); self.pts = []
        p = mock.patch.multiple(A, capture_screen=lambda: ("img", 100, 100, 200, 200), log_history=lambda *a, **k: None, scale_point=lambda x, y, sw, sh, rw, rh: (x * 2, y * 2))
        p.start(); self.addCleanup(p.stop)
        A.STATE["stop"] = False; A.STATE["quit"] = False

    def pl(self):
        return P.Pilot("tok", self.st, lambda *a: "yes", point=lambda x, y, hold=0.42: self.pts.append((x, y, hold)), live=False)

    def test_parse(self):
        self.assertEqual(P.Pilot.parse_show("Göster: kaydet düğmesi"), (True, "kaydet düğmesi"))
        self.assertEqual(P.Pilot.parse_show("nerede ayarlar menüsü")[0], True)
        self.assertEqual(P.Pilot.parse_show("youtube aç")[0], False)
        self.assertEqual(P.Pilot.parse_show("göster")[0], False)

    def test_sadece_isaretler_eylem_uygulamaz(self):
        with mock.patch.object(A, "call", return_value={"action": {"type": "click", "x": 10, "y": 20}, "thought": "Sol üstte kaydet düğmesi"}), mock.patch.object(A, "do_action") as da:
            out = self.pl().run("göster: kaydet düğmesi")
        da.assert_not_called(); self.assertEqual(self.pts, [(20, 40, 2.6)]); self.assertIn("kaydet", out)

    def test_bulunamazsa_aciklar(self):
        with mock.patch.object(A, "call", return_value={"action": {"type": "done", "message": "Ekranda yok; Dosya menüsünde olabilir."}}):
            self.assertIn("Dosya menüsünde", self.pl().run("nerede kaydet"))
        self.assertEqual(self.pts, [])


try:
    import PIL  # noqa
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False


def _png_b64(color, box=None, boxcolor=None, size=(640, 360)):
    import base64, io
    from PIL import Image, ImageDraw
    im = Image.new("RGB", size, color)
    if box:
        ImageDraw.Draw(im).rectangle(box, fill=boxcolor)
    b = io.BytesIO(); im.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode("ascii")


@unittest.skipUnless(HAVE_PIL, "Pillow yok")
class TestLiveVerify(unittest.TestCase):
    def test_ayni_ekran_degismedi(self):
        a = _png_b64("white"); self.assertFalse(A.screen_changed(a, a, {"type": "click", "x": 100, "y": 100}, 640, 360))

    def test_hedef_bolge_degisti(self):
        old = _png_b64("white"); new = _png_b64("white", (80, 80, 130, 130), "black")
        self.assertTrue(A.screen_changed(old, new, {"type": "click", "x": 100, "y": 100}, 640, 360))

    def test_uzak_bolge_degisimi_tiklamayi_engellemez(self):
        old = _png_b64("white"); new = _png_b64("white", (500, 300, 560, 340), "black")
        self.assertFalse(A.screen_changed(old, new, {"type": "click", "x": 100, "y": 100}, 640, 360))

    def test_surukle_iki_noktayi_da_kontrol_eder(self):
        old = _png_b64("white"); new = _png_b64("white", (480, 280, 540, 330), "black")
        self.assertTrue(A.screen_changed(old, new, {"type": "drag", "x": 100, "y": 100, "x2": 500, "y2": 300}, 640, 360))

    def test_yazi_icin_buyuk_degisim(self):
        self.assertTrue(A.screen_changed(_png_b64("white"), _png_b64("black"), {"type": "type", "text": "x"}, 640, 360))
        self.assertFalse(A.screen_changed(_png_b64("white"), _png_b64("white", (0, 0, 20, 20), "black"), {"type": "type", "text": "x"}, 640, 360))

    def test_bozuk_gorsel_eski_davranis(self):
        self.assertFalse(A.screen_changed("!!", "??", {"type": "click", "x": 1, "y": 1}, 10, 10))


class TestHumanActions(unittest.TestCase):
    def test_yeni_eylemler_gecerli(self):
        for a in ({"type": "drag", "x": 1, "y": 2, "x2": 3, "y2": 4}, {"type": "move", "x": 1, "y": 2}, {"type": "triple_click", "x": 1, "y": 2},
                  {"type": "middle_click", "x": 1, "y": 2}, {"type": "hscroll", "dy": 5}, {"type": "key", "keys": "alt+left"}, {"type": "key", "keys": "ctrl+plus"}):
            self.assertEqual(A.valid_action(a), a)

    def test_surukle_hedefsiz_gecersiz(self):
        with self.assertRaises(RuntimeError):
            A.valid_action({"type": "drag", "x": 1, "y": 2})

    def test_failsafe_kapali(self):
        import types
        fake = types.SimpleNamespace(FAILSAFE=True, PAUSE=1)
        with mock.patch.dict(sys.modules, {"pyautogui": fake}):
            A.need_gui()
        self.assertFalse(fake.FAILSAFE)

    def test_do_action_surukle_ve_ucuncu_tik(self):
        calls = []
        class G(object):
            def moveTo(s, x, y, duration=0): calls.append(("moveTo", x, y))
            def dragTo(s, x, y, duration=0, button="left"): calls.append(("dragTo", x, y))
            def tripleClick(s, x, y): calls.append(("triple", x, y))
            def middleClick(s, x, y): calls.append(("middle", x, y))
            def hscroll(s, n): calls.append(("hscroll", n))
        with mock.patch.object(A, "need_gui", return_value=G()):
            A.do_action({"type": "drag", "x": 10, "y": 10, "x2": 50, "y2": 60}, 100, 100, 200, 200)
            A.do_action({"type": "triple_click", "x": 10, "y": 10}, 100, 100, 200, 200)
            A.do_action({"type": "middle_click", "x": 10, "y": 10}, 100, 100, 200, 200)
            A.do_action({"type": "hscroll", "dy": 3}, 100, 100, 200, 200)
        self.assertEqual(calls, [("moveTo", 20, 20), ("dragTo", 100, 120), ("triple", 20, 20), ("middle", 20, 20), ("hscroll", 3)])

    @unittest.skipUnless(HAVE_PIL, "Pillow yok")
    def test_pilot_bayat_ekranda_dokunmaz_yeniden_bakar(self):
        shots = [(_png_b64("white"), 640, 360, 640, 360), (_png_b64("white", (80, 80, 130, 130), "black"), 640, 360, 640, 360), (_png_b64("white", (80, 80, 130, 130), "black"), 640, 360, 640, 360)]
        calls = {"n": 0}
        def step(name, params):
            calls["n"] += 1
            return {"action": {"type": "click", "x": 100, "y": 100} if calls["n"] == 1 else {"type": "done", "message": "ok"}, "thought": "tıkla"}
        st = P.Settings(os.path.join(tempfile.mkdtemp(), "p.json")); logs = []
        pl = P.Pilot("tok", st, lambda *a: "yes", log=lambda k, t: logs.append(t), live=False)
        with mock.patch.object(A, "call", side_effect=step), mock.patch.object(A, "capture_screen", side_effect=shots), mock.patch.object(A, "do_action") as da:
            pl.run("pencereyi kapat de")
        da.assert_not_called()
        self.assertTrue(any("ekran değişti" in l for l in logs))

    @unittest.skipUnless(HAVE_PIL, "Pillow yok")
    def test_surekli_degisen_ekranda_takilmaz_en_fazla_iki_kez_atlar(self):
        def mk(i):
            return (_png_b64("white", (40, 40, 240, 240), "black" if i % 2 else "white"), 640, 360, 640, 360)
        seq = [mk(i) for i in range(40)]; it = iter(seq)
        calls = {"n": 0}
        def step(name, params):
            calls["n"] += 1
            return {"action": {"type": "click", "x": 100, "y": 100} if calls["n"] <= 3 else {"type": "done", "message": "ok"}, "thought": "tıkla"}
        st = P.Settings(os.path.join(tempfile.mkdtemp(), "p.json"))
        pl = P.Pilot("tok", st, lambda *a: "yes", live=False)
        with mock.patch.object(A, "call", side_effect=step), mock.patch.object(A, "capture_screen", side_effect=lambda: next(it)), \
                mock.patch.object(A, "do_action", return_value="tık") as da, mock.patch.object(P.time, "sleep"):
            pl.run("videoya tıkla")
        self.assertEqual(da.call_count, 1)


@unittest.skipUnless(HAVE_PIL, "Pillow yok")
class TestLiveWatcher(unittest.TestCase):
    def test_degisim_sayilir_ve_oturur(self):
        frames = [(_png_b64("white"),) * 1 + (1, 1, 1, 1), (_png_b64("black"), 1, 1, 1, 1), (_png_b64("black"), 1, 1, 1, 1)]
        it = iter(frames); t = [0.0]
        w = P.LiveWatcher(capture=lambda: next(it), clock=lambda: t[0])
        self.assertTrue(w.tick()); t[0] = 1.0; self.assertTrue(w.tick()); t[0] = 2.0; self.assertFalse(w.tick())
        shot, sig, at = w.snapshot()
        self.assertEqual(w.changes, 2); self.assertEqual(at, 1.0)

    def test_yakalama_hatasi_sessiz(self):
        def boom(): raise RuntimeError("x")
        self.assertFalse(P.LiveWatcher(capture=boom).tick())

    def test_settle_izleyiciyle_durulunca_doner(self):
        st = P.Settings(os.path.join(tempfile.mkdtemp(), "p.json"))
        pl = P.Pilot("tok", st, lambda *a: "yes", live=False)
        t = [0.0]; fr = (_png_b64("black"), 1, 1, 1, 1)
        w = P.LiveWatcher(capture=lambda: fr, clock=lambda: t[0]); w.tick(); t[0] = 0.0
        pl.watcher = w; t[0] = 5.0
        with mock.patch.object(P.time, "sleep"):
            self.assertEqual(pl.settle("eski-imza"), fr)


if __name__ == "__main__":
    unittest.main()
