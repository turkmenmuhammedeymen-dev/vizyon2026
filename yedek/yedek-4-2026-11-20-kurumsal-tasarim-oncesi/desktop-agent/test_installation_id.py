import os
import tempfile
import unittest
import uuid

import aethrion_agent


class InstallationIdTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.old_home = aethrion_agent.HOME
        self.old_file = aethrion_agent.INSTALLATION_ID_FILE
        aethrion_agent.HOME = self.temp_dir.name
        aethrion_agent.INSTALLATION_ID_FILE = os.path.join(self.temp_dir.name, ".parse-installation-id")

    def tearDown(self):
        aethrion_agent.HOME = self.old_home
        aethrion_agent.INSTALLATION_ID_FILE = self.old_file
        self.temp_dir.cleanup()

    def test_installation_id_is_stable_for_same_device(self):
        first = aethrion_agent.get_installation_id()
        second = aethrion_agent.get_installation_id()
        self.assertEqual(first, second)
        self.assertEqual(str(uuid.UUID(first)), first)

    def test_invalid_saved_id_is_replaced(self):
        os.makedirs(aethrion_agent.HOME, exist_ok=True)
        with open(aethrion_agent.INSTALLATION_ID_FILE, "w", encoding="ascii") as f:
            f.write("not-a-uuid")
        value = aethrion_agent.get_installation_id()
        self.assertEqual(str(uuid.UUID(value)), value)
        with open(aethrion_agent.INSTALLATION_ID_FILE, "r", encoding="ascii") as f:
            self.assertEqual(f.read(), value)


if __name__ == "__main__":
    unittest.main()
