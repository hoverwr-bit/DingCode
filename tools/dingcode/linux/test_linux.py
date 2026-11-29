import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

import dingcode_linux as linux


class LinuxClientTests(unittest.TestCase):
    def test_note_carries_type_status_and_spaced_labels(self):
        note = linux.build_note(
            [
                {"id": 1, "x": 100, "y": 100, "pin_type": "bug", "note": "a"},
                {"id": 2, "x": 110, "y": 100, "pin_type": "question", "note": "b"},
            ],
            800, 600, True,
        )
        self.assertEqual(note["schema"], "dingcode-desktop-v1")
        self.assertEqual(note["platform"], "linux")
        self.assertEqual([p["pin_type"] for p in note["pins"]], ["bug", "question"])
        self.assertTrue(all(p["status"] == "open" for p in note["pins"]))
        self.assertEqual(len(note["labels"]), 2)
        a, b = note["labels"]
        self.assertFalse(a["x_px"] < b["x_px"] + b["w_px"] and b["x_px"] < a["x_px"] + a["w_px"] and a["y_px"] < b["y_px"] + b["h_px"] and b["y_px"] < a["y_px"] + a["h_px"])


    def test_x11_capture_when_display_is_open(self):
        caps = linux.capabilities()
        if not os.environ.get("DISPLAY"):
            self.assertFalse(caps["x11"])
            return
        self.assertTrue(caps["x11"])
        shot = linux.capture_x11(16, 16)
        self.assertTrue(shot[2].startswith(b"\x89PNG"))

    def test_export_writes_pin_note_locally(self):
        from unittest import mock
        with tempfile.TemporaryDirectory() as home:
            with mock.patch.dict(os.environ, {"DINGCODE_HOME": home}, clear=False):
                session = linux.Session()
                session.add_pin(40, 50, "community pin")
                out = os.path.join(home, "out")
                with mock.patch.object(linux, "capture_x11", return_value=None):
                    note = session.export(out)
                self.assertEqual(note["pin_count"], 1)
                self.assertTrue(os.path.isfile(os.path.join(out, "anno-linux.json")))



if __name__ == "__main__":
    unittest.main()
