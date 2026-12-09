import importlib.util, os, unittest
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "aethrion_agent.py")
s = importlib.util.spec_from_file_location("ag", p); ag = importlib.util.module_from_spec(s); s.loader.exec_module(ag)

class T(unittest.TestCase):
    def test_code(self):
        self.assertEqual(ag.parse_code("abcd-2345"), "ABCD2345")
        self.assertEqual(ag.parse_code("https://aethrion.dev/?desk=ABCD2345"), "ABCD2345")
        self.assertEqual(ag.parse_code("kısa"), "")
    def test_danger(self):
        self.assertTrue(ag.is_dangerous("rm -rf /"))
        self.assertTrue(ag.is_dangerous("format c:"))
        self.assertFalse(ag.is_dangerous("dir"))
    def test_scale(self):
        self.assertEqual(ag.scale_point(640, 360, 1280, 720, 2560, 1440), (1280, 720))
        self.assertEqual(ag.scale_point(9999, -5, 1280, 720, 2560, 1440), (2559, 0))
    def test_valid(self):
        self.assertEqual(ag.valid_action({"type": "wait"})["type"], "wait")
        for bad in ({"type": "x"}, {"type": "key", "keys": "alt+f4"}, {"type": "run", "command": "rm -rf /"}, {"type": "open_url", "url": "file:///etc/passwd"}, None):
            with self.assertRaises(Exception): ag.valid_action(bad)

if __name__ == "__main__":
    unittest.main()
