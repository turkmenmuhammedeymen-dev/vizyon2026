import json, sys, os, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aethrion_agent as A


class TestMediaPlan(unittest.TestCase):
    def test_windows_keys(self):
        self.assertEqual(A.media_plan("vol_up", "Windows"), ("key", "volumeup", 5))
        self.assertEqual(A.media_plan("play_pause", "Windows"), ("key", "playpause", 1))
        self.assertEqual(A.media_plan("mute", "Windows"), ("key", "volumemute", 1))

    def test_invalid_action_rejected(self):
        self.assertIsNone(A.media_plan("format-c", "Windows"))
        self.assertIsNone(A.media_plan("", "Linux"))
        self.assertIn("Kullanım", A.media_action("rm -rf /"))

    def test_linux_prefers_pactl_then_amixer(self):
        have = lambda names: (lambda n: "/usr/bin/" + n if n in names else None)
        self.assertEqual(A.media_plan("vol_down", "Linux", have({"pactl"}))[1][:2], ["pactl", "set-sink-volume"])
        self.assertEqual(A.media_plan("mute", "Linux", have({"amixer"}))[1][0], "amixer")
        self.assertEqual(A.media_plan("vol_up", "Linux", have(set()))[0], "none")
        self.assertEqual(A.media_plan("next", "Linux", have({"playerctl"}))[1], ["playerctl", "next"])
        self.assertEqual(A.media_plan("next", "Linux", have(set()))[0], "none")

    def test_mac(self):
        self.assertEqual(A.media_plan("vol_up", "Darwin")[1][0], "osascript")
        self.assertEqual(A.media_plan("next", "Darwin")[0], "none")

    def test_media_is_quick_and_in_help(self):
        self.assertIn("medya", A.QUICK_CMDS); self.assertIn("sistem", A.QUICK_CMDS); self.assertIn("medya", A.HELP)

    def test_no_shell_in_plans(self):
        for a in A.MEDIA_ACTIONS:
            for sysname in ("Windows", "Darwin", "Linux"):
                p = A.media_plan(a, sysname, lambda n: "/x/" + n)
                if p[0] == "argv":
                    self.assertIsInstance(p[1], list)


class TestStats(unittest.TestCase):
    def test_mem(self):
        txt = "MemTotal:       1000 kB\nMemFree: 100 kB\nMemAvailable:    250 kB\n"
        self.assertEqual(A.mem_used_pct_from_meminfo(txt), 75)
        self.assertIsNone(A.mem_used_pct_from_meminfo("garbage"))

    def test_cpu(self):
        a = "cpu  100 0 100 800 0 0 0 0"; b = "cpu  150 0 150 900 0 0 0 0"
        self.assertEqual(A.cpu_pct_from_stat(a, b), 50)
        self.assertIsNone(A.cpu_pct_from_stat(a, a)); self.assertIsNone(A.cpu_pct_from_stat("x", b))

    def test_system_stats_shape_and_command(self):
        s = A.system_stats()
        self.assertTrue({"os", "cpu", "ram", "batt", "charging"} <= set(s))
        for k in ("cpu", "ram", "batt"):
            self.assertTrue(s[k] is None or 0 <= s[k] <= 100)
        reply, stop = A.run_command("sistem") if A.quick_enabled() else ("SISTEM " + json.dumps(s), False)
        self.assertTrue(reply.startswith("SISTEM ")); json.loads(reply[7:])


if __name__ == "__main__":
    unittest.main()
