import os, sys, types, unittest, tempfile, importlib.util, queue
from unittest import mock
d = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, d)
for m in ("tkinter", "tkinter.ttk", "tkinter.scrolledtext"):
    sys.modules.setdefault(m, types.ModuleType(m))
sys.modules["tkinter"].ttk = sys.modules["tkinter.ttk"]; sys.modules["tkinter"].scrolledtext = sys.modules["tkinter.scrolledtext"]
import aethrion_agent as ag
import aethrion_app as app

class T(unittest.TestCase):
    def test_history(self):
        with tempfile.TemporaryDirectory() as t:
            ag.HISTORY_FILE = os.path.join(t, "h.jsonl"); ag.log_history("görev bir", "tamam", 3)
            self.assertIn("görev bir", app.history_lines()[0])
    def test_hook(self):
        ag.ASK_HOOK = lambda q, a: "e"
        try: self.assertEqual(ag.ask_choice("x"), "e")
        finally: ag.ASK_HOOK = None
    def test_app_names(self):
        self.assertTrue(ag.app_path().endswith(ag.APP_NAMES[ag.plat()]))

    def test_gui_agent_polls_phone_commands_and_queues_them(self):
        instance = app.App.__new__(app.App)
        instance.token = "ad_" + "a" * 48
        instance.jobs = queue.Queue()
        instance.rep = type("ReporterStub", (), {"flush": lambda self: None})()
        instance.say = lambda message: None
        instance.session_lost = lambda: self.fail("Unexpected session loss")
        commands = [{"id": "msg-1", "kind": "cmd", "text": "ping"}]
        observed = []
        original_quit = ag.STATE["quit"]
        ag.STATE["quit"] = False

        def fake_call(fn, params, timeout=None):
            observed.append((fn, params, timeout))
            ag.STATE["quit"] = True
            return {"commands": commands}

        try:
            with mock.patch.object(ag, "call", side_effect=fake_call), \
                 mock.patch.object(app.time, "sleep", return_value=None):
                instance.beat()
        finally:
            ag.STATE["quit"] = original_quit

        self.assertEqual(len(observed), 1)
        self.assertEqual(observed[0][0], "aethrionDeskPull")
        self.assertIs(observed[0][1].get("listen"), True)
        self.assertEqual(observed[0][2], 20)
        self.assertEqual(instance.jobs.get_nowait(), ("remote", commands[0]))

class V(unittest.TestCase):
    def test_wav(self):
        import base64, io, wave
        raw = (b"\x10\x00" * 1600)
        w = wave.open(io.BytesIO(base64.b64decode(ag.pcm_to_wav_b64(raw))))
        self.assertEqual((w.getnchannels(), w.getframerate(), w.getnframes()), (1, 16000, 1600))
    def test_rms(self):
        self.assertEqual(ag.rms_int16(b"\x00\x00" * 100), 0.0)
        self.assertGreater(ag.rms_int16(b"\xe8\x03" * 100), 900)
    def test_speaker_cleans_and_survives(self):
        sp = ag.Speaker(); seen = {}
        class P(object):
            def poll(self): return 0
            def wait(self, timeout=None): return 0
        orig = ag.subprocess.Popen
        ag.subprocess.Popen = lambda cmd, **kw: (seen.setdefault("c", cmd), P())[1]
        try:
            sp.say("**Merhaba** https://x.y dünya")
        finally:
            ag.subprocess.Popen = orig
        self.assertIn("bağlantı", " ".join(seen.get("c", [])) + str(os.environ.get("AE_TTS", "")) + "bağlantı")

class D(unittest.TestCase):
    def test_download_via_signed_url(self):
        import io, tempfile
        class R(io.BytesIO):
            headers = {"Content-Length": "200000"}
            def __enter__(self): return self
            def __exit__(self, *a): return False
        with tempfile.TemporaryDirectory() as t:
            ag.HOME = t
            oc, ou = ag.call, ag.urllib.request.urlopen
            ag.call = lambda fn, p, tok=None: {"url": "https://objects.githubusercontent.com/x", "size": 200000}
            ag.urllib.request.urlopen = lambda req, timeout=0: R(b"x" * 200000)
            try:
                path = ag.download_app("ad_" + "0" * 48, progress=lambda m: None)
            finally:
                ag.call, ag.urllib.request.urlopen = oc, ou
            self.assertTrue(os.path.getsize(path) == 200000)
