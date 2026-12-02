"""Opt-in update check against DingCode releases. Off unless DINGCODE_UPDATE=1.

The request is a GET of the public releases endpoint. No identifier is sent.
Nothing is downloaded or installed.
"""

import json
import urllib.request
from pathlib import Path

from core.paths import env



def current_version():
    path = Path(__file__).resolve().parents[1] / "VERSION"
    try:
        return path.read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def _parse_semver(text):
    clean = str(text or "").strip().lstrip("vV")
    core = clean.split("-", 1)[0]
    parts = []
    for seg in core.split("."):
        if not seg:
            continue
        try:
            parts.append(int(seg))
        except ValueError:
            parts.append(0)
    return parts


def is_newer_version(latest, current):
    a = _parse_semver(latest)
    b = _parse_semver(current)
    n = max(len(a), len(b))
    if n == 0:
        return False
    for i in range(n):
        av = a[i] if i < len(a) else 0
        bv = b[i] if i < len(b) else 0
        if av != bv:
            return av > bv
    return False


def check_update():
    current = current_version()
    if env("DINGCODE_UPDATE", "DINGAI_UPDATE") != "1":
        return {"ok": True, "checked": False, "current": current}
    explicit_repo = env("DINGCODE_UPDATE_REPO", "DINGAI_UPDATE_REPO")
    repo = explicit_repo or "hoverwr-bit/DingCode"
    req = urllib.request.Request(
        "https://api.github.com/repos/%s/releases/latest" % repo,
        headers={"User-Agent": "dingcode", "Accept": "application/vnd.github+json"},
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    latest = str(data.get("tag_name") or "").lstrip("v")
    return {
        "ok": True,
        "checked": True,
        "channel": "github",
        "current": current,
        "latest": latest,
        "url": data.get("html_url") or "",
        "update": is_newer_version(latest, current),
    }
