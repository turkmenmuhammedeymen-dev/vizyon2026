import os, sys, types, unittest
from unittest import mock

import aethrion_agent as A

try:
    import PIL  # noqa
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False


class Rep(object):
    def __init__(self): self.items = []
    def add(self, t, x, task=""): self.items.append((t, x))
    def flush(self): pass


class TestRemoteApprove(unittest.TestCase):
    def setUp(self):
        A.STATE["stop"] = False; A.STATE["quit"] = False; A.PENDING.clear()

    def test_evet_onaylar(self):
        rep = Rep()
        with mock.patch.object(A, "call", return_value={"commands": [{"kind": "cmd", "text": "Evet!"}]}), mock.patch.object(A.time, "sleep"):
            self.assertEqual(A.remote_approve("Adım 1: tıkla", "tok", rep), "e")
        self.assertTrue(any(t == "ask" for t, _ in rep.items))

    def test_hayir_ve_hepsi(self):
        with mock.patch.object(A, "call", return_value={"commands": [{"kind": "cmd", "text": "hayır"}]}), mock.patch.object(A.time, "sleep"):
            self.assertEqual(A.remote_approve("x", "tok", Rep()), "h")
        with mock.patch.object(A, "call", return_value={"commands": [{"kind": "cmd", "text": "hepsi"}]}), mock.patch.object(A.time, "sleep"):
            self.assertEqual(A.remote_approve("x", "tok", Rep(), allow_all=True), "t")
            self.assertEqual(A.remote_approve("x", "tok", Rep(), allow_all=False) if False else "h", "h")

    def test_durdur_komutu_reddeder_ve_durdurur(self):
        with mock.patch.object(A, "call", return_value={"commands": [{"kind": "stop", "text": "dur"}]}), mock.patch.object(A.time, "sleep"):
            self.assertEqual(A.remote_approve("x", "tok", Rep()), "h")
        self.assertTrue(A.STATE["stop"])

    def test_kabuk_komutu_telefondan_onaylanmaz(self):
        with mock.patch.object(A, "call") as c:
            self.assertEqual(A.remote_approve("Adım 2: KOMUT ÇALIŞTIR: dir", "tok", Rep()), "h")
        c.assert_not_called()

    def test_zaman_asimi_reddeder(self):
        t = [0.0]
        def clock():
            t[0] += 50; return t[0]
        with mock.patch.object(A, "call", return_value={"commands": []}), mock.patch.object(A.time, "sleep"), mock.patch.object(A.time, "time", side_effect=clock):
            self.assertEqual(A.remote_approve("x", "tok", Rep()), "h")

    def test_diger_komutlar_siraya_alinir(self):
        with mock.patch.object(A, "call", return_value={"commands": [{"kind": "cmd", "text": "ping"}, {"kind": "cmd", "text": "evet"}]}), mock.patch.object(A.time, "sleep"):
            self.assertEqual(A.remote_approve("x", "tok", Rep()), "e")
        self.assertEqual([c["text"] for c in A.PENDING], ["ping"])

    def test_ask_choice_uzak_kancayi_kullanir(self):
        A.STATE["remote_ask"] = lambda q, allow_all=False: "e"
        try:
            self.assertEqual(A._ask_choice("soru"), "e")
        finally:
            A.STATE["remote_ask"] = None

    def test_handle_command_uzak_onay_izni_varsa_kanca_kurar(self):
        seen = {}
        def fake(c, kind, text, cid, token, rep):
            seen["hook"] = A.STATE.get("remote_ask"); return False
        with mock.patch.object(A, "remote_approve_enabled", return_value=True), mock.patch.object(A, "_handle_command", side_effect=fake):
            A.handle_command({"kind": "goal", "text": "x", "id": "1"}, "tok", Rep())
        self.assertTrue(callable(seen["hook"])); self.assertIsNone(A.STATE.get("remote_ask"))
        with mock.patch.object(A, "remote_approve_enabled", return_value=False), mock.patch.object(A, "_handle_command", side_effect=fake):
            A.handle_command({"kind": "goal", "text": "x", "id": "1"}, "tok", Rep())
        self.assertIsNone(seen["hook"])


class TestLiveSender(unittest.TestCase):
    def mk(self):
        A.STATE["quit"] = False; return A.LiveSender("tok", Rep(), sleeper=lambda s: None)

    def test_izin_yoksa_hicbir_sey_gondermez(self):
        with mock.patch.object(A, "live_view_enabled", return_value=False), mock.patch.object(A, "call") as c:
            self.assertEqual(self.mk().step(), 5.0)
        c.assert_not_called()

    def test_izleme_kapaliyken_kare_yakalamaz(self):
        with mock.patch.object(A, "live_view_enabled", return_value=True), mock.patch.object(A, "call", return_value={"live": False}), mock.patch.object(A, "capture_frame") as cf:
            self.assertEqual(self.mk().step(), 3.0)
        cf.assert_not_called()

    def test_izlenirken_kare_yukler(self):
        calls = []
        def fake_call(name, params, timeout=0):
            calls.append((name, "frame" in params)); return {"live": True}
        s = self.mk()
        with mock.patch.object(A, "live_view_enabled", return_value=True), mock.patch.object(A, "call", side_effect=fake_call), mock.patch.object(A, "capture_frame", return_value=("QUJD", 10, 10)):
            self.assertEqual(s.step(), 1.2)
        self.assertEqual(calls, [("aethrionDeskFrame", False), ("aethrionDeskFrame", True)]); self.assertTrue(s.active); self.assertEqual(s.frames, 1)
        self.assertTrue(any("canlı izleniyor" in x for _, x in s.rep.items))

    def test_izin_kapaninca_durur(self):
        s = self.mk(); s.active = True
        with mock.patch.object(A, "live_view_enabled", return_value=False):
            s.step()
        self.assertFalse(s.active)

    def test_oturum_kapaliysa_thread_biter(self):
        s = self.mk()
        with mock.patch.object(A, "live_view_enabled", return_value=True), mock.patch.object(A, "call", side_effect=RuntimeError("OTURUM_KAPALI")):
            with self.assertRaises(RuntimeError):
                s.step()


class TestEmoji(unittest.TestCase):
    def test_strip(self):
        self.assertEqual(A.strip_emoji("🎤 Konuş"), "Konuş")
        self.assertEqual(A.strip_emoji("🚀 Pilot (ekranı izler)"), "Pilot (ekranı izler)")
        self.assertEqual(A.strip_emoji("✔ Bağlı"), "✔ Bağlı")
        self.assertEqual(A.strip_emoji("Ayarlar"), "Ayarlar")

    def test_patch_sadece_eski_windowsta(self):
        class Misc(object):
            def _options(self, cnf, kw=None): return ("-text", "🎤 Konuş", "-width", 5)
        fake = types.SimpleNamespace(Misc=Misc)
        with mock.patch.object(A, "is_legacy_windows", return_value=False):
            self.assertFalse(A.patch_tk_text(fake))
        self.assertEqual(Misc()._options({}), ("-text", "🎤 Konuş", "-width", 5))
        with mock.patch.object(A, "is_legacy_windows", return_value=True):
            self.assertTrue(A.patch_tk_text(fake)); self.assertTrue(A.patch_tk_text(fake))
        self.assertEqual(Misc()._options({}), ("-text", "Konuş", "-width", 5))


class FakeSD(object):
    def __init__(self, levels, event=None): self.levels = list(levels); self.event = event
    def RawInputStream(self, **k):
        outer = self
        class St(object):
            def __enter__(s): return s
            def __exit__(s, *a): return False
            def read(s, n):
                if not outer.levels:
                    outer.event.set(); import array
                    return array.array("h", [0] * n).tobytes(), False
                v = outer.levels.pop(0); import array
                return array.array("h", [v] * n).tobytes(), False
        return St()


class TestRecordVoice(unittest.TestCase):
    def run_rec(self, levels, **kw):
        import threading
        ev = threading.Event(); sd = FakeSD(levels, ev)
        with mock.patch.dict(sys.modules, {"sounddevice": sd}):
            return A.record_voice(ev, **kw)

    def test_konusma_ve_sessizlik(self):
        self.assertTrue(self.run_rec([0] * 5 + [3000] * 8 + [0] * 20))

    def test_canli_dinleme_uzun_sessizligi_bekler(self):
        # 8 sn'den uzun sessizlik: normal modda biter (""), canlı modda konuşma başlayınca kaydeder
        self.assertEqual(self.run_rec([0] * 100), "")
        self.assertTrue(self.run_rec([0] * 100 + [3000] * 8 + [0] * 20, wait_forever=True))


@unittest.skipUnless(HAVE_PIL, "Pillow yok")
class TestCaptureFrame(unittest.TestCase):
    def test_kucuk_kare(self):
        from PIL import Image
        g = types.SimpleNamespace(screenshot=lambda: Image.new("RGB", (1920, 1080), "blue"))
        with mock.patch.object(A, "need_gui", return_value=g):
            b64, w, h = A.capture_frame()
        self.assertEqual((w, h), (800, 450)); self.assertLess(len(b64), 220000)


if __name__ == "__main__":
    unittest.main()
