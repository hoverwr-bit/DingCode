"""Opt-in update check against DingCode releases. Off unless DINGCODE_UPDATE=1.

The request is a GET of the public releases endpoint. No identifier is sent.
Nothing is downloaded or installed.
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

from core.paths import env

DEFAULT_REPO = "hoverwr-bit/DingCode"
BREW_UPGRADE_CMD = "brew upgrade --cask hoverwr-bit/tap/dingcode"
_ALLOWED_RELEASE_HOSTS = {"github.com", "dingcode.dingkit.dev", "dingkit.dev"}
_ALLOWED_API_HOSTS = {"api.github.com", "dingcode.dingkit.dev", "dingkit.dev"}
_MAX_NOTES_CHARS = 1200


class _SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    def __init__(self, allow_localhost=False):
        self._allow_localhost = allow_localhost

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urllib.parse.urljoin(req.full_url, newurl)
        _validate_fetch_url(target, allow_localhost=self._allow_localhost)
        return super().redirect_request(req, fp, code, msg, headers, target)


def _validate_fetch_url(url, allow_localhost=False):
    parsed = urllib.parse.urlparse(str(url or "").strip())
    host = (parsed.hostname or "").lower()
    if parsed.scheme == "https" and host in _ALLOWED_API_HOSTS:
        return
    if allow_localhost and parsed.scheme == "http" and host in ("127.0.0.1", "localhost"):
        return
    raise ValueError("Refused untrusted update endpoint: %s" % url)


def _open_safe_json(url, headers, timeout=8, allow_localhost=False):
    _validate_fetch_url(url, allow_localhost=allow_localhost)
    opener = urllib.request.build_opener(_SafeRedirectHandler(allow_localhost=allow_localhost))
    req = urllib.request.Request(url, headers=headers)
    with opener.open(req, timeout=timeout) as resp:
        return json.loads(resp.read(256 * 1024).decode("utf-8"))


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


def _sanitize_notes(raw_notes):
    text = str(raw_notes or "").replace("\r\n", "\n").replace("\r", "\n").strip()
    if len(text) <= _MAX_NOTES_CHARS:
        return text, False
    return text[:_MAX_NOTES_CHARS].rstrip() + "\n…", True


def _safe_release_url(url, fallback):
    candidate = str(url or "").strip()
    if not candidate:
        return fallback
    try:
        parsed = urllib.parse.urlparse(candidate)
    except ValueError:
        return fallback
    if parsed.scheme != "https" or (parsed.hostname or "").lower() not in _ALLOWED_RELEASE_HOSTS:
        return fallback
    return candidate


def _fetch_github_release(repo, tag=None, timeout=8):
    clean_repo = "/".join(urllib.parse.quote(seg, safe="") for seg in str(repo or "").strip("/").split("/") if seg)
    if tag:
        clean_tag = urllib.parse.quote(str(tag).strip().lstrip("vV"), safe=".-_")
        url = "https://api.github.com/repos/%s/releases/tags/v%s" % (clean_repo, clean_tag)
    else:
        url = "https://api.github.com/repos/%s/releases/latest" % clean_repo
    return _open_safe_json(
        url,
        headers={"User-Agent": "dingcode", "Accept": "application/vnd.github+json"},
        timeout=timeout,
    )


def check_update(force=False):
    current = current_version()
    if not force and env("DINGCODE_UPDATE", "DINGAI_UPDATE") != "1":
        return {"ok": True, "checked": False, "current": current}
    explicit_repo = env("DINGCODE_UPDATE_REPO", "DINGAI_UPDATE_REPO")
    repo = explicit_repo or DEFAULT_REPO
    override_url = env("DINGCODE_UPDATE_URL", "DINGAI_UPDATE_URL")
    if override_url:
        data = _open_safe_json(
            override_url,
            headers={"User-Agent": "dingcode", "Accept": "application/vnd.github+json"},
            timeout=8,
            allow_localhost=True,
        )
    else:
        data = _fetch_github_release(repo, timeout=8)
    latest = str(data.get("tag_name") or data.get("version") or "").lstrip("vV")
    fallback_url = "https://github.com/%s/releases/latest" % repo
    notes, truncated = _sanitize_notes(data.get("body") or data.get("notes") or "")
    return {
        "ok": True,
        "checked": True,
        "channel": "github",
        "current": current,
        "latest": latest,
        "url": _safe_release_url(data.get("html_url"), fallback_url),
        "notes": notes,
        "notes_truncated": truncated,
        "published_at": str(data.get("published_at") or ""),
        "upgrade_cmd": BREW_UPGRADE_CMD,
        "update": is_newer_version(latest, current),
    }
