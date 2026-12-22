import http.client
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

HAVE_GIT = shutil.which("git") is not None
requires_git = unittest.skipUnless(HAVE_GIT, "git not available")

from core.i18n import t
from core.update import check_update, current_version, is_newer_version
from core.layout import layout_callouts
from core.schema import normalize_note, normalize_pin
from core.sync import folder_set_status, list_folder_pins, list_pins, load_settings, publish_folder, publish_note, set_pin_status


class SchemaTests(unittest.TestCase):
    def test_unknown_type_and_status_fall_back(self):
        pin = normalize_pin({"id": 3, "x_px": 10, "y_px": 12, "pin_type": "nope", "status": "done"})
        self.assertEqual(pin["pin_type"], "bug")
        self.assertEqual(pin["status"], "open")

    def test_note_counts_pins(self):
        note = normalize_note({"platform": "linux", "pins": [{"id": 1, "x_px": 4, "y_px": 5, "pin_type": "question"}]})
        self.assertEqual(note["schema"], "dingcode-desktop-v1")
        self.assertEqual(note["pin_count"], 1)
        self.assertEqual(note["pins"][0]["pin_type"], "question")
        self.assertEqual(note["pins"][0]["status"], "open")


class LayoutTests(unittest.TestCase):
    def test_prefers_the_right_and_avoids_overlap(self):
        bounds = {"x": 0, "y": 0, "w": 800, "h": 600}
        one = layout_callouts([{"id": 1, "ax": 100, "ay": 100, "w": 40, "h": 20}], [], bounds)[0]
        self.assertEqual(one["x"], 118)
        self.assertEqual(one["y"], 90)
        self.assertTrue(one["leader"])
        two = layout_callouts([
            {"id": 1, "ax": 100, "ay": 100, "w": 80, "h": 22},
            {"id": 2, "ax": 110, "ay": 100, "w": 80, "h": 22},
        ], [], bounds)
        def hits(a, b):
            x1, y1 = max(a["x"], b["x"]), max(a["y"], b["y"])
            x2, y2 = min(a["x"] + a["w"], b["x"] + b["w"]), min(a["y"] + a["h"], b["y"] + b["h"])
            return x2 > x1 and y2 > y1
        self.assertFalse(hits(two[0], two[1]))


class FolderSyncTests(unittest.TestCase):
    def test_two_writers_keep_both_pins(self):
        with tempfile.TemporaryDirectory() as root:
            note = {
                "project": "app",
                "file": "note-a",
                "screenshot": "shot.png",
                "pins": [
                    {"id": 1, "x_px": 1, "y_px": 2, "pin_type": "bug"},
                    {"id": 2, "x_px": 8, "y_px": 9, "pin_type": "change"},
                ],
            }
            publish_folder(root, note, b"\x89PNG")
            other = dict(note)
            other["file"] = "note-b"
            other["pins"] = [{"id": 1, "x_px": 3, "y_px": 4, "pin_type": "question"}]
            publish_folder(root, other)
            rows = list_folder_pins(root, "app")
            self.assertEqual(len(rows), 3)
            updated = folder_set_status(root, "app", "note-a", 1, "ai-fixed", verification=b"png", comment="checked")
            self.assertEqual(updated["status"], "ai-fixed")
            self.assertEqual(updated["comments"][0]["body"], "checked")
            with open(os.path.join(root, "projects", "app", "pins", "note-a--1.json"), encoding="utf-8") as fh:
                saved = json.loads(fh.read())
            self.assertEqual(saved["verification"], "verify-note-a-1.png")

    def test_local_store_backs_community_pins(self):
        from unittest import mock
        with tempfile.TemporaryDirectory() as home:
            with mock.patch.dict(os.environ, {"DINGCODE_HOME": home, "DINGCODE_PROJECT_NAME": "demo"}, clear=False):
                for key in ("DINGCODE_MODE", "DINGAI_MODE", "DINGCODE_SHARE_DIR", "DINGAI_SHARE_DIR",
                            "DINGCODE_TEAM_URLS", "DINGAI_TEAM_URLS", "ANNO_TEAM_URLS",
                            "DINGCODE_LICENSE", "DINGAI_LICENSE"):
                    os.environ.pop(key, None)
                res = publish_note({
                    "file": "n1",
                    "project": "demo",
                    "screenshot": "s.png",
                    "pins": [{"id": 1, "x_px": 5, "y_px": 6, "pin_type": "bug", "note": "local"}],
                }, b"\x89PNG")
                self.assertEqual(res["mode"], "local")
                listed = list_pins("demo")
                self.assertTrue(listed["ok"])
                self.assertEqual(listed["mode"], "local")
                self.assertEqual(len(listed["pins"]), 1)
                self.assertEqual(listed["pins"][0]["note_id"], "n1")
                updated = set_pin_status("demo", "n1", "1", "ai-fixed", comment="done")
                self.assertTrue(updated["ok"])
                self.assertEqual(updated["pin"]["status"], "ai-fixed")




class LanguageTests(unittest.TestCase):
    def test_catalog_has_three_languages_and_update_stays_offline(self):
        from core.i18n import catalog
        self.assertEqual(current_version(), "0.1.4")
        old = os.environ.pop("DINGAI_UPDATE", None)
        lang = os.environ.get("DINGAI_LANG")
        os.environ["DINGAI_LANG"] = "vi"
        try:
            self.assertEqual(t("save"), "Lưu")
            self.assertFalse(check_update()["checked"])
            self.assertTrue(is_newer_version("0.2.0", "0.1.0"))
            self.assertTrue(is_newer_version("v0.1.10", "0.1.2"))
            self.assertFalse(is_newer_version("0.1.0", "0.1.0"))
            self.assertFalse(is_newer_version("0.0.9", "0.1.0"))
            cat = catalog()
            for key in ("license.title", "license.community", "license.pro", "license.team",
                        "license.install", "license.invalid", "license.expired",
                        "license.upgrade", "license.team_activation",
                        "menu.update", "dlg.update.copy_brew", "dlg.update.notes_title"):
                self.assertIn(key, cat)
                for code in ("zh", "en", "vi"):
                    self.assertTrue(cat[key].get(code), (key, code))
        finally:
            if old is None:
                os.environ.pop("DINGAI_UPDATE", None)
            else:
                os.environ["DINGAI_UPDATE"] = old
            if lang is None:
                os.environ.pop("DINGAI_LANG", None)
            else:
                os.environ["DINGAI_LANG"] = lang

    def test_github_update_sanitizes_url_and_truncates_notes(self):
        from http.server import BaseHTTPRequestHandler, HTTPServer

        long_notes = "Fix item\n" * 260

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                body = json.dumps({
                    "tag_name": "v0.9.0",
                    "body": long_notes,
                    "html_url": "javascript:alert(1)",
                    "published_at": "2026-12-22T01:02:03Z",
                }).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *args):
                pass

        srv = HTTPServer(("127.0.0.1", 0), Handler)
        th = threading.Thread(target=srv.serve_forever, daemon=True)
        th.start()
        saved = {k: os.environ.get(k) for k in ("DINGCODE_UPDATE", "DINGCODE_UPDATE_URL", "DINGCODE_UPDATE_REPO")}
        try:
            os.environ.pop("DINGCODE_UPDATE", None)
            os.environ["DINGCODE_UPDATE_REPO"] = "hoverwr-bit/DingCode"
            os.environ["DINGCODE_UPDATE_URL"] = "http://127.0.0.1:%d/releases/latest" % srv.server_address[1]
            res = check_update(force=True)
            self.assertTrue(res["ok"])
            self.assertTrue(res["checked"])
            self.assertEqual(res["channel"], "github")
            self.assertEqual(res["latest"], "0.9.0")
            self.assertTrue(res["update"])
            self.assertEqual(res["url"], "https://github.com/hoverwr-bit/DingCode/releases/latest")
            self.assertTrue(res["notes_truncated"])
            self.assertLessEqual(len(res["notes"]), 1210)
            self.assertEqual(res["upgrade_cmd"], "brew upgrade --cask hoverwr-bit/tap/dingcode")
        finally:
            srv.shutdown()
            srv.server_close()
            for k, v in saved.items():
                if v is None:
                    os.environ.pop(k, None)
                else:
                    os.environ[k] = v




class PathTests(unittest.TestCase):
    def test_old_home_moves_and_old_env_is_read(self):
        from core.paths import data_home, env, project_root_name
        saved = {key: os.environ.get(key) for key in ("HOME", "USERPROFILE", "DINGCODE_HOME", "DINGAI_HOME", "DINGCODE_LANG", "DINGAI_LANG")}
        try:
            with tempfile.TemporaryDirectory() as tmp:
                # Windows 的 expanduser/Path.home 只认 USERPROFILE，不认 HOME；
                # 两个都指到 tmp 才保证测试绝不碰真实用户目录。
                os.environ["HOME"] = tmp
                os.environ["USERPROFILE"] = tmp
                for key in ("DINGCODE_HOME", "DINGAI_HOME", "DINGCODE_LANG", "DINGAI_LANG"):
                    os.environ.pop(key, None)
                marker = Path(tmp) / "DingAI" / "marker.txt"
                marker.parent.mkdir()
                marker.write_text("old", encoding="utf-8")
                self.assertEqual(data_home(), str(Path(tmp) / "DingCode"))
                self.assertEqual((Path(tmp) / "DingCode" / "marker.txt").read_text(encoding="utf-8"), "old")
                self.assertFalse((Path(tmp) / "DingAI").exists())
                os.environ["DINGAI_LANG"] = "vi"
                self.assertEqual(env("DINGCODE_LANG", "DINGAI_LANG"), "vi")
                os.environ["DINGCODE_LANG"] = "en"
                self.assertEqual(env("DINGCODE_LANG", "DINGAI_LANG"), "en")
                os.environ["DINGCODE_LANG"] = ""
                self.assertEqual(env("DINGCODE_LANG", "DINGAI_LANG"), "vi")
                project = Path(tmp) / "proj"
                (project / ".dingai").mkdir(parents=True)
                self.assertEqual(project_root_name(str(project)), ".dingai")
                (project / ".dingcode").mkdir()
                self.assertEqual(project_root_name(str(project)), ".dingcode")
        finally:
            for key, value in saved.items():
                if value is None:
                    os.environ.pop(key, None)
                else:
                    os.environ[key] = value




if __name__ == "__main__":
    unittest.main()
