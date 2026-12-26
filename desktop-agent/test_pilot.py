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
        return P.Pilot("tok", self.settings, gate, log=lambda k, t: self.logs.append((k, t)))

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
        return P.Pilot("tok", self.st, lambda *a: "yes", point=lambda x, y, hold=0.42: self.pts.append((x, y, hold)))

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


if __name__ == "__main__":
    unittest.main()
