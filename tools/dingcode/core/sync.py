"""Opt-in publish: local files, a shared folder, or the team server.

The local store (<data_home>/projects/<project>/{notes,pins,shots}) is
Community and backs `pins`, `mark-fixed`, `confirm`, and `reopen`. The shared
folder and the team server are DingCode Pro (feature "sync"); without it the
settings fall back to the local store.
"""

import json
import os
import re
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


_DANGEROUS_SEG_RE = re.compile(r'[/\\\x00-\x1f<>:"|?*]+')


def _safe_segment(value, fallback="item"):
    text = _DANGEROUS_SEG_RE.sub("-", str(value or "").strip())
    while ".." in text:
        text = text.replace("..", "-")
    text = text.strip(" .")
    return text or fallback


def _assert_within(target, base):
    base_path = Path(base)
    if base_path.is_symlink():
        raise ValueError("Symlink store root is not allowed")
    real_base = os.path.realpath(str(base_path))
    target_path = Path(target)
    if target_path.is_symlink():
        raise ValueError("Symlink target is not allowed")
    real_target = os.path.realpath(str(target_path))
    try:
        if os.path.commonpath([real_target, real_base]) != real_base:
            raise ValueError("Path escapes DingCode store boundary")
    except ValueError:
        raise ValueError("Path escapes DingCode store boundary")
    return Path(real_target)


def _pin_name(note_id, pin_id):
    return "%s--%s.json" % (_safe_segment(note_id, "note"), _safe_segment(pin_id, "pin"))


def safe_project(name):
    return _safe_segment(name, "inbox")


def publish_folder(root, note, png_bytes=None):
    note = normalize_note(note)
    project = safe_project(note["project"])
    note["project"] = project
    note_id = _safe_segment(note.get("file") or note.get("id") or "note", "note")
    note["file"] = note_id
    projects_root = Path(root) / "projects"
    base = _assert_within(projects_root / project, projects_root)
    shot = note.get("screenshot") or ""
    if shot:
        shot = _safe_segment(os.path.basename(shot), "shot.png")
        note["screenshot"] = shot
    note_dest = _assert_within(base / "notes" / (note_id + ".json"), base)
    _atomic_write(note_dest, json.dumps(note, ensure_ascii=False, indent=2))
    if png_bytes and shot:
        dest = _assert_within(base / "shots" / shot, base)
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
        pin_dest = _assert_within(base / "pins" / name, base)
        _atomic_write(pin_dest, json.dumps(row, ensure_ascii=False, indent=2))
        pins.append(name)
    return {"project": project, "note_id": note_id, "pins": pins}


def list_folder_pins(root, project=None):
    base = Path(root) / "projects"
    rows = []
    if not base.exists() or base.is_symlink():
        return rows
    projects = [_assert_within(base / safe_project(project), base)] if project else [p for p in base.iterdir() if p.is_dir() and not p.is_symlink()]
    for proj in projects:
        pin_dir = proj / "pins"
        if not pin_dir.is_dir() or pin_dir.is_symlink():
            continue
        for path in sorted(pin_dir.glob("*.json")):
            try:
                rows.append(json.loads(path.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                continue
    return rows


def folder_set_status(root, project, note_id, pin_id, status, verification=None, comment=None, actor="agent"):
    safe_proj = safe_project(project)
    safe_nid = _safe_segment(note_id, "note")
    safe_pid = _safe_segment(pin_id, "pin")
    projects_root = Path(root) / "projects"
    base = _assert_within(projects_root / safe_proj, projects_root)
    path = _assert_within(base / "pins" / _pin_name(safe_nid, safe_pid), base)
    if not path.exists():
        return None
    row = json.loads(path.read_text(encoding="utf-8"))
    row["status"] = status
    if comment:
        row.setdefault("comments", []).append({"author": actor, "body": comment})
    if verification:
        dest = _assert_within(base / "shots" / ("verify-%s-%s.png" % (safe_nid, safe_pid)), base)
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
