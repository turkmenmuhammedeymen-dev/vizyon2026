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
    def test_rejects_non_http_schemes(self):
        for value in ("javascript:alert(1)", "file:///C:/Windows", "data:text/plain,x"):
            with self.assertRaises(RuntimeError):
                agent.safe_url(value)

    def test_accepts_http_and_https(self):
        self.assertEqual(agent.safe_url("https://example.com"), "https://example.com")
        self.assertEqual(agent.safe_url("http://localhost"), "http://localhost")

    def test_rejects_whitespace_and_control_chars_in_urls(self):
        for value in ("https://example.com/a b", "https://example.com/\\nheader"):
            with self.assertRaises(RuntimeError):
                agent.safe_url(value)

    def test_hotkey_policy_is_allowlisted(self):
        self.assertIn("ctrl+c", agent.SAFE_HOTKEYS)
        self.assertNotIn("ctrl+alt+delete", agent.SAFE_HOTKEYS)
        self.assertNotIn("win+r", agent.SAFE_HOTKEYS)

    def test_read_only_ping_does_not_need_gui(self):
        result, stop = agent.run_command("ping")
        self.assertTrue(result.startswith("pong"))
        self.assertFalse(stop)


if __name__ == "__main__":
    unittest.main()
