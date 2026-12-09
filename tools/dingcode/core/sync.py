"""Opt-in publish: local files, a shared folder, or the team server.

The local store (<data_home>/projects/<project>/{notes,pins,shots}) is
Community and backs `pins`, `mark-fixed`, `confirm`, and `reopen`. The shared
folder and the team server are DingCode Pro (feature "sync"); without it the
settings fall back to the local store.
"""

import json
import os
from pathlib import Path

from core.paths import data_home, env
from core.schema import normalize_note


def settings_path():
    return Path(data_home()) / "settings.json"


def local_root():
    """Root of the local pin store (same layout as a shared folder)."""
    return Path(data_home())


def sync_enabled():
    """Shared folder / personal sync needs the "sync" feature (Pro or Team)."""
    return False




def load_settings(path=None):
    data = {}
    file = Path(path) if path else settings_path()
    try:
        data = json.loads(file.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    if not isinstance(data, dict):
        data = {}
    project = env("DINGCODE_PROJECT_NAME", "DINGAI_PROJECT_NAME") or data.get("project") or "inbox"
    mode = "local"
    share = ""
    server = ""
    token = ""
    locked = False
    redact = False
    return {"mode": mode, "share_dir": share, "server_url": server.rstrip("/"), "token": token, "project": project, "redact": redact,
            "sync_locked": locked}


def _atomic_write(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def _pin_name(note_id, pin_id):
    safe = str(note_id).replace("/", "-")
    return "%s--%s.json" % (safe, pin_id)


def safe_project(name):
    text = str(name or "inbox").replace("\\", "-").replace("/", "-").strip(" .")
    return text or "inbox"


def publish_folder(root, note, png_bytes=None):
    note = normalize_note(note)
    project = safe_project(note["project"])
    note["project"] = project
    note_id = note.get("file") or note.get("id") or "note"
    base = Path(root) / "projects" / project
    _atomic_write(base / "notes" / (str(note_id) + ".json"), json.dumps(note, ensure_ascii=False, indent=2))
    shot = note.get("screenshot") or ""
    if png_bytes and shot:
        dest = base / "shots" / os.path.basename(shot)
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + ".tmp")
        tmp.write_bytes(png_bytes)
        os.replace(tmp, dest)
    pins = []
    for pin in note["pins"]:
        row = dict(pin)
        row["note_id"] = note_id
        row["project"] = project
        row["screenshot"] = shot
        name = _pin_name(note_id, pin.get("id"))
        _atomic_write(base / "pins" / name, json.dumps(row, ensure_ascii=False, indent=2))
        pins.append(name)
    return {"project": project, "note_id": note_id, "pins": pins}


def list_folder_pins(root, project=None):
    base = Path(root) / "projects"
    rows = []
    if not base.exists():
        return rows
    projects = [base / project] if project else [p for p in base.iterdir() if p.is_dir()]
    for proj in projects:
        pin_dir = proj / "pins"
        if not pin_dir.is_dir():
            continue
        for path in sorted(pin_dir.glob("*.json")):
            try:
                rows.append(json.loads(path.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                continue
    return rows


def folder_set_status(root, project, note_id, pin_id, status, verification=None, comment=None, actor="agent"):
    path = Path(root) / "projects" / project / "pins" / _pin_name(note_id, pin_id)
    if not path.exists():
        return None
    row = json.loads(path.read_text(encoding="utf-8"))
    row["status"] = status
    if comment:
        row.setdefault("comments", []).append({"author": actor, "body": comment})
    if verification:
        dest = Path(root) / "projects" / project / "shots" / ("verify-%s-%s.png" % (note_id, pin_id))
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(".tmp")
        tmp.write_bytes(verification)
        os.replace(tmp, dest)
        row["verification"] = dest.name
    _atomic_write(path, json.dumps(row, ensure_ascii=False, indent=2))
    return row


def _attach_shot_paths(rows, root, default_project):
    for row in rows:
        shot = os.path.basename(str(row.get("screenshot") or ""))
        if shot:
            row["screenshot_path"] = str(Path(root) / "projects" / safe_project(row.get("project") or default_project) / "shots" / shot)
    return rows




def publish_note(note, png_bytes=None, settings=None):
    cfg = settings or load_settings()
    note = dict(note)
    note["project"] = note.get("project") or cfg["project"]
    return {"mode": "local", **publish_folder(local_root(), note, png_bytes)}


def list_pins(project=None, settings=None):
    cfg = settings or load_settings()
    project = safe_project(project or cfg["project"])
    root = local_root()
    rows = _attach_shot_paths(list_folder_pins(root, project), root, project)
    return {"ok": True, "mode": "local", "pins": rows}


def set_pin_status(project, note_id, pin_id, status, verification=None, comment=None, settings=None, actor="agent"):
    cfg = settings or load_settings()
    project = safe_project(project)
    row = folder_set_status(local_root(), project, note_id, pin_id, status, verification, comment, actor)
    return {"ok": row is not None, "mode": "local", "pin": row}
