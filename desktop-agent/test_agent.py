#!/usr/bin/env python3
"""Offline safety/regression tests for the AETHRION desktop agent."""
import importlib.util
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location("aethrion_agent", ROOT / "aethrion_agent.py")
agent = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(agent)


class DesktopAgentSafetyTests(unittest.TestCase):
    def test_start_mode_menu_and_command_line_overrides(self):
        self.assertEqual(agent.choose_start_mode(["--uygulama"], interactive=True), "app")
        self.assertEqual(agent.choose_start_mode(["--kumanda"], interactive=True), "phone")
        self.assertEqual(agent.choose_start_mode([], interactive=False), "phone")
        self.assertEqual(agent.choose_start_mode([], interactive=True, input_fn=lambda prompt: "1"), "app")
        self.assertEqual(agent.choose_start_mode([], interactive=True, input_fn=lambda prompt: "2"), "phone")
        self.assertEqual(agent.choose_start_mode([], interactive=True, input_fn=lambda prompt: ""), "phone")

    def test_cmd_launcher_builds_executable_command_and_preserves_args(self):
        command = agent.build_cmd_launcher(r"C:\\AETHRION\\agent.exe")
        self.assertIn("agent.exe", command)
        self.assertTrue(command.endswith(" %*\r\n"))

    def test_cmd_launcher_supports_python_source_mode(self):
        command = agent.build_cmd_launcher(r"C:\\Python\\python.exe", r"C:\\AETHRION\\aethrion_agent.py")
        self.assertIn("python.exe", command)
        self.assertIn("aethrion_agent.py", command)

    def test_user_path_entry_is_added_only_once(self):
        import os
        entry = os.path.abspath("AETHRION_TEST_BIN")
        current = os.pathsep.join([os.path.abspath("Windows"), entry])
        updated = agent.path_with_entry(current, entry)
        self.assertEqual(updated.split(os.pathsep).count(entry), 1)

    def test_rejects_non_http_schemes(self):
        for value in ("javascript:alert(1)", "file:///C:/Windows", "data:text/plain,x"):
            with self.assertRaises(RuntimeError):
                agent.safe_url(value)

    def test_accepts_http_and_https(self):
        self.assertEqual(agent.safe_url("https://example.com"), "https://example.com")
        self.assertEqual(agent.safe_url("http://localhost"), "http://localhost")

    def test_rejects_whitespace_and_control_chars_in_urls(self):
        for value in ("https://example.com/a b", "https://example.com/\nheader"):
            with self.assertRaises(RuntimeError):
                agent.safe_url(value)

    def test_hotkey_policy_is_allowlisted(self):
        self.assertIn("ctrl+c", agent.SAFE_HOTKEYS)
        self.assertNotIn("ctrl+alt+delete", agent.SAFE_HOTKEYS)
        self.assertNotIn("win+r", agent.SAFE_HOTKEYS)

    def test_quick_mode_only_skips_prompt_for_low_risk_commands(self):
        asked = []
        orig_ask, orig_choice, orig_q, orig_wb, orig_g = agent.ask, agent.ask_choice, agent.quick_enabled, agent.webbrowser.open, agent.need_gui
        agent.ask_choice = lambda q, **kw: (asked.append(q), "h")[1]
        agent.quick_enabled = lambda: True
        agent.webbrowser.open = lambda u: True
        agent.need_gui = lambda: (_ for _ in ()).throw(RuntimeError("gui yok"))
        try:
            reply, _ = agent.run_command("ac https://www.youtube.com/")
            self.assertTrue(reply.startswith("Açıldı") and not asked)
            reply, _ = agent.run_command("yaz merhaba")  # yüksek risk: hızlı modda bile sorar
            self.assertEqual(len(asked), 1)
            self.assertIn("onaylamadı", reply)
            agent.quick_enabled = lambda: False
            agent.run_command("ac https://www.youtube.com/")
            self.assertEqual(len(asked), 2)
        finally:
            agent.ask, agent.ask_choice, agent.quick_enabled, agent.webbrowser.open, agent.need_gui = orig_ask, orig_choice, orig_q, orig_wb, orig_g

    def test_read_only_ping_does_not_need_gui(self):
        result, stop = agent.run_command("ping")
        self.assertTrue(result.startswith("pong"))
        self.assertFalse(stop)

    def test_console_chat_typed_message_is_sent_and_spoken_reply_can_be_muted(self):
        sent = []
        orig = agent.call
        agent.call = lambda fn, params, token=None: (sent.append((fn, params)) or {"reply": "merhaba", "heard": params.get("text")})
        agent._SPEAKER["mute"] = True
        try:
            agent.console_chat_line("selam nasılsın", "tok", None)
        finally:
            agent.call = orig; agent._SPEAKER["mute"] = False
        self.assertEqual(sent[0][0], "aethrionDeskChat")
        self.assertEqual(sent[0][1]["text"], "selam nasılsın")
        self.assertEqual(agent.CHAT_HISTORY[-1]["text"], "merhaba")

    def test_console_routes_remote_setup_and_wol_commands_locally(self):
        calls = []
        original_run, original_print = agent.run_command, agent._p
        agent.run_command = lambda text: (calls.append(text) or ("ok", False))
        agent._p = lambda *args, **kwargs: None
        try:
            agent.console_chat_line("uzak-kontrol-hazirla", "tok", None)
            agent.console_chat_line("wol-izin aa:bb:cc:dd:ee:ff", "tok", None)
        finally:
            agent.run_command, agent._p = original_run, original_print
        self.assertEqual(calls, ["uzak-kontrol-hazirla", "wol-izin aa:bb:cc:dd:ee:ff"])

    def test_run_goal_handles_greeting_without_screen_or_provider(self):
        class Reporter(object):
            def __init__(self): self.events = []
            def add(self, kind, message, task_id=None): self.events.append((kind, message, task_id))
        rep = Reporter()
        original = agent.log_history
        agent.log_history = lambda *args: None
        try:
            result = agent.run_goal("merhaba", "token", rep, "test")
        finally:
            agent.log_history = original
        self.assertIn("AETHRION hazır", result)
        self.assertTrue(any("ekran analizi gerekmiyor" in event[1] for event in rep.events))

    def test_run_goal_routes_youtube_without_screen_analysis(self):
        class Reporter(object):
            def __init__(self): self.events = []
            def add(self, kind, message, task_id=None): self.events.append((kind, message, task_id))
        rep = Reporter()
        original_run, original_history = agent.run_command, agent.log_history
        calls = []
        agent.run_command = lambda command: (calls.append(command) or ("Açıldı: https://www.youtube.com", False))
        agent.log_history = lambda *args: None
        try:
            result = agent.run_goal("youtube aç", "token", rep, "test")
        finally:
            agent.run_command, agent.log_history = original_run, original_history
        self.assertEqual(calls, ["ac https://www.youtube.com"])
        self.assertIn("Açıldı", result)

    def test_run_command_launches_desktop_and_phone_panels(self):
        calls = []
        old_popen, old_webopen = agent.subprocess.Popen, agent.webbrowser.open
        old_ui, old_quit = agent.STATE.get("ui_mode"), agent.STATE.get("quit")
        agent.STATE["ui_mode"] = False; agent.STATE["quit"] = False
        agent.subprocess.Popen = lambda command, **kwargs: calls.append(("process", command))
        agent.webbrowser.open = lambda url: calls.append(("url", url))
        try:
            self.assertIn("masaüstü uygulaması açılıyor", agent.run_command("uygulama aç")[0])
            self.assertTrue(agent.STATE["quit"])
            agent.STATE["quit"] = False
            self.assertIn("telefon kumandası", agent.run_command("telefon aç")[0])
            agent.STATE["ui_mode"] = True
            self.assertIn("zaten açık", agent.run_command("uygulama aç")[0])
            self.assertEqual(len(calls), 2)
        finally:
            agent.subprocess.Popen, agent.webbrowser.open = old_popen, old_webopen
            agent.STATE["ui_mode"], agent.STATE["quit"] = old_ui, old_quit
        self.assertEqual(calls[0][0], "process")
        self.assertEqual(calls[1], ("url", "https://aethrion.dev/kumanda.html"))

    def test_console_chat_ping_is_local(self):
        out = []
        orig = agent.call
        agent.call = lambda *a, **k: out.append("net")
        try:
            agent.console_chat_line("ping", "tok", None)
        finally:
            agent.call = orig
        self.assertEqual(out, [])

    def test_wol_helpers(self):
        self.assertEqual(agent.norm_mac("AA-BB-CC-DD-EE-FF"), "aa:bb:cc:dd:ee:ff")
        self.assertEqual(agent.norm_mac("xyz"), "")
        self.assertEqual(len(agent.local_mac()), 17)

    def test_wol_magic_packet_contains_six_ff_and_sixteen_mac_copies(self):
        import socket
        sent = []
        class FakeSocket(object):
            def setsockopt(self, *args): pass
            def sendto(self, packet, address): sent.append((packet, address))
            def close(self): pass
        original = socket.socket
        original_broadcasts = agent.wol_broadcast_addresses
        socket.socket = lambda *args, **kwargs: FakeSocket()
        agent.wol_broadcast_addresses = lambda: ["192.168.1.255", "255.255.255.255"]
        try:
            agent.send_wol("aa:bb:cc:dd:ee:ff")
        finally:
            socket.socket = original
            agent.wol_broadcast_addresses = original_broadcasts
        self.assertEqual(len(sent), 4)
        self.assertEqual(sent[0][0][:6], b"\xff" * 6)
        self.assertEqual(sent[0][0][6:], bytes.fromhex("aabbccddeeff") * 16)
        self.assertEqual([x[1] for x in sent], [
            ("192.168.1.255", 9), ("192.168.1.255", 7),
            ("255.255.255.255", 9), ("255.255.255.255", 7)
        ])

    def test_wol_broadcast_addresses_always_include_global_broadcast(self):
        self.assertIn("255.255.255.255", agent.wol_broadcast_addresses())

    def test_wol_status_is_read_only_and_reports_adapter_capabilities(self):
        from types import SimpleNamespace
        calls = []
        old_system, old_run = agent.platform.system, agent.subprocess.run
        agent.platform.system = lambda: "Windows"
        agent.subprocess.run = lambda command, **kwargs: (calls.append(command) or SimpleNamespace(stdout="TEST", stderr="", returncode=0))
        try:
            result = agent.wol_status()
        finally:
            agent.platform.system, agent.subprocess.run = old_system, old_run
        self.assertIn("wake_from_any", calls[0])
        self.assertIn("wake_armed", calls[2])
        self.assertIn("MAC", result)
        self.assertGreaterEqual(len(calls), 6)


    def test_linux_app_candidates_are_lists(self):
        for name, spec in agent.APP_ALLOW.items():
            lin = spec["Linux"]
            self.assertTrue(lin and isinstance(lin[0], list) or name == "dosya gezgini")


    def test_network_timeout_is_reported_without_uncaught_exception(self):
        class TimeoutContext(object):
            def __enter__(self):
                raise TimeoutError("The read operation timed out")
            def __exit__(self, *args):
                return False
        original = agent.urllib.request.urlopen
        agent.urllib.request.urlopen = lambda *a, **k: TimeoutContext()
        try:
            with self.assertRaisesRegex(RuntimeError, "zaman aşımına"):
                agent.call("aethrionDeskPull", {"token": "x"})
        finally:
            agent.urllib.request.urlopen = original

    def test_persistent_permissions_are_allowlisted_and_revocable(self):
        original_home = agent.HOME
        original_config = agent.CONFIG_FILE
        import tempfile, os
        with tempfile.TemporaryDirectory() as d:
            agent.HOME = d
            agent.CONFIG_FILE = os.path.join(d, "desk.json")
            agent.save_config({"token": "ad_" + "a" * 48, "always_allow": ["goal:click", "goal:run", "shell:anything"]})
            self.assertTrue(agent.allowed_always("goal:click"))
            self.assertFalse(agent.allowed_always("goal:run"))
            self.assertFalse(agent.allowed_always("shell:anything"))
            agent.revoke_always("goal:click")
            self.assertFalse(agent.allowed_always("goal:click"))
            agent.revoke_all_always()
            self.assertEqual(agent.load_config().get("always_allow"), [])
        agent.HOME = original_home
        agent.CONFIG_FILE = original_config

    def test_remote_control_grant_is_scoped_and_revocable(self):
        import tempfile, os
        original_home, original_config, original_ask = agent.HOME, agent.CONFIG_FILE, agent.ask_choice
        with tempfile.TemporaryDirectory() as d:
            agent.HOME = d
            agent.CONFIG_FILE = os.path.join(d, "desk.json")
            agent.save_config({"token": "ad_" + "a" * 48, "always_allow": []})
            agent.ask_choice = lambda *a, **k: "e"
            try:
                reply, stop = agent.run_command("uzak-kontrol-hazirla")
                self.assertFalse(stop)
                self.assertIn("Uzaktan kontrol hazır", reply)
                self.assertTrue(agent.allowed_always("goal:screen_access"))
                self.assertTrue(agent.allowed_always("goal:click"))
                self.assertTrue(agent.allowed_always("remote:tikla"))
                self.assertFalse(agent.allowed_always("goal:run"))
                self.assertFalse(agent.allowed_always("remote:shell"))
                agent.run_command("uzak-kontrol-kapat")
                self.assertFalse(agent.allowed_always("goal:screen_access"))
                self.assertFalse(agent.allowed_always("remote:tikla"))
            finally:
                agent.ask_choice = original_ask
                agent.HOME, agent.CONFIG_FILE = original_home, original_config

    def test_wol_persistent_permission_is_bound_to_exact_mac(self):
        mac = "aa:bb:cc:dd:ee:ff"
        self.assertTrue(agent.valid_persistent_scope("remote:uyandir:" + mac))
        self.assertFalse(agent.valid_persistent_scope("remote:uyandir:aa:bb:cc:dd:ee:gg"))
        self.assertFalse(agent.valid_persistent_scope("remote:uyandir:aa:bb:cc:dd:ee:ff:11"))

    def test_power_action_validation_and_no_force(self):
        self.assertIn("Kullanım", agent.power_action("format"))
        calls = []
        orig = agent.subprocess.Popen
        agent.subprocess.Popen = lambda c, *a, **k: calls.append(c)
        try:
            agent.power_action("kapat")
        finally:
            agent.subprocess.Popen = orig
        flat = " ".join(" ".join(c) for c in calls)
        self.assertNotIn("/f", flat.split())
        self.assertNotIn("-f", flat.split())


if __name__ == "__main__":
    unittest.main()
