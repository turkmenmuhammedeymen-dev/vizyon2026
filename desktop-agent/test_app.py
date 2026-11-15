import os, sys, types, unittest, tempfile, importlib.util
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
