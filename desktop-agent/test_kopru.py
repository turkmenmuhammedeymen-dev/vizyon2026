import json, os, sys, tempfile, unittest
from unittest import mock
sys.path.insert(0, os.path.dirname(__file__))
import aethrion_kopru as K
import aethrion_agent as A


class KopruTests(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        A.CONFIG_FILE = os.path.join(self.d, "kopru.json")
        A.HOME = self.d
        K._WAKES[:] = []

    def test_mac_izni_olmadan_uyandirmaz(self):
        with mock.patch.object(A, "send_wol") as w:
            self.assertIn("izinli değil", K.run_cmd("uyandir AA:BB:CC:DD:EE:FF"))
            w.assert_not_called()

    def test_izinli_mac_uyandirir_ve_uc_kez_dener(self):
        K.add_mac("aa-bb-cc-dd-ee-ff")
        with mock.patch.object(A, "send_wol", return_value="gönderildi") as w, mock.patch.object(K.time, "sleep"):
            self.assertIn("3 kez", K.run_cmd("uyandir AA:BB:CC:DD:EE:FF"))
            self.assertEqual(w.call_count, 3)

    def test_hiz_siniri(self):
        K.add_mac("AA:BB:CC:DD:EE:FF")
        with mock.patch.object(A, "send_wol", return_value="x"), mock.patch.object(K.time, "sleep"):
            for _ in range(K.MAX_WAKES_PER_MIN):
                K.run_cmd("uyandir AA:BB:CC:DD:EE:FF")
            self.assertIn("Çok sık", K.run_cmd("uyandir AA:BB:CC:DD:EE:FF"))

    def test_kabuk_ve_gorev_reddedilir(self):
        self.assertIn("yalnızca", K.run_cmd("cmd rm -rf /"))
        self.assertIn("yalnızca", K.run_cmd("ekran"))

    def test_priz_sadece_ozel_ip(self):
        self.assertTrue(K.private_url("http://192.168.1.50/relay/0?turn=on"))
        self.assertFalse(K.private_url("http://example.com/x"))
        self.assertFalse(K.private_url("https://192.168.1.5/x"))
        self.assertFalse(K.private_url("http://8.8.8.8/x"))
        self.assertFalse(K.private_url("http://169.254.169.254/latest"))
        with self.assertRaises(ValueError):
            K.set_priz("http://evil.com/on", "http://192.168.1.5/off")

    def test_priz_ve_pc_ac(self):
        K.add_mac("AA:BB:CC:DD:EE:FF")
        K.set_priz("http://192.168.1.50/on", "http://192.168.1.50/off")
        calls = []
        with mock.patch.object(K, "http_get", side_effect=lambda u, t=8: (calls.append(u), (200, "ok"))[1]), \
             mock.patch.object(A, "send_wol", return_value="w"), mock.patch.object(K.time, "sleep"):
            out = K.run_cmd("pc-ac")
        self.assertEqual(calls, ["http://192.168.1.50/on"])
        self.assertIn("Priz ac", out)
        self.assertIn("kez gönderildi", out)

    def test_izin_kalici_ve_kaldirilir(self):
        K.add_mac("AA:BB:CC:DD:EE:FF"); K.add_mac("AA:BB:CC:DD:EE:FF")
        self.assertEqual(K.allowed_macs(), ["aa:bb:cc:dd:ee:ff"])
        K.remove_mac("AA:BB:CC:DD:EE:FF")
        self.assertEqual(K.allowed_macs(), [])

    def test_gecersiz_mac(self):
        with self.assertRaises(ValueError):
            K.add_mac("zz")

    def test_baglanti_izinleri_korur(self):
        K.add_mac("AA:BB:CC:DD:EE:FF")
        saved = K.cfg_get()
        A.save_config({"token": "ad_" + "0" * 48, "name": "x"})
        keep = K.cfg_get(); keep["izinli_mac"] = saved["izinli_mac"]; K.cfg_set(keep)
        self.assertEqual(K.allowed_macs(), ["aa:bb:cc:dd:ee:ff"])
        self.assertTrue(A.load_config())


if __name__ == "__main__":
    unittest.main()
