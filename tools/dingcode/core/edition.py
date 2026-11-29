"""DingCode editions: community (open source), pro, team.

The edition comes only from a signed DC2 license. This file maps editions to
features. Community is the public repository; pro and team code paths live in
the private repository and are stripped from the public export.
"""


EDITIONS = ("community", "pro", "team")

# feature -> minimum edition
FEATURE_MIN = {
    # community
    "pin": "community",        # 定位钉（四端）+ pin 类型
    "prompt": "community",     # 复制 JSON / handoff 规则
    "mcp": "community",        # CLI + MCP（pins / mark-fixed / handoff）
    "i18n": "community",
    "extension": "community",
    "update": "community",
    # pro
    "marks": "pro",            # 箭头 / 方框 / 椭圆 / 聚光 / 文字
    "scope": "pro",            # 改动范围检查 + 回退
    "record": "pro",           # 记录页 + 逐颗撤回
    "autofix": "pro",          # 引擎预设 / autofix / result / revert
    "release": "pro",          # 发布评审 / 归档 / 回退
    "session": "pro",          # 会话冲突检测
    "voice": "pro",            # 语音备注
    "redact": "pro",           # 截图脱敏
    "steps": "pro",            # 步骤录制（SOP / repro）
    "verify": "pro",           # 前后对比验证
    "export": "pro",           # markdown / github 等导出器
    "sync": "pro",             # 共享目录 / 服务器同步
    # team
    "team-server": "team",     # 团队服务端 + 看板 + 席位
}

_RANK = {name: i for i, name in enumerate(EDITIONS)}


class EditionError(Exception):
    """Raised when a feature needs a higher edition."""


def detect(project=""):
    """(edition, info) from the installed license."""
    return "community", {"reason": "community-build"}


def features(edition=None, project=""):
    if edition is None:
        edition = detect(project)[0]
    return {name for name, minimum in FEATURE_MIN.items() if _RANK[edition] >= _RANK[minimum]}


def enabled(feature, edition=None, project=""):
    return feature in features(edition, project)


def require(feature, edition=None, project=""):
    if edition is None:
        edition = detect(project)[0]
    if not enabled(feature, edition):
        minimum = FEATURE_MIN.get(feature, "pro")
        raise EditionError(
            "%s needs DingCode %s (current: %s). "
            "Install a license with: dingcode license install <key>"
            % (feature, minimum.capitalize(), edition)
        )
    return True


def describe(project=""):
    edition, info = detect(project)
    return {"edition": edition, "features": sorted(features(edition)), "license": info}
