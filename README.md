# DingCode

**给写代码的 AI 用的屏幕定位钉。** 在任意 App 或网页上点一下，你的 coding agent 拿到的是一段机器可读的 JSON，而不是一句“改左上角那个按钮”。

DingCode drops pins on any app or web page and exports JSON: app, window, pixel coordinates, nearby OCR text and, inside a browser, the DOM element under the pin. Paste it into Claude Code, Codex, Cursor, Gemini CLI or any other agent, or let the agent read it through the built-in MCP server.

This repository is **DingCode Community**: free and open source under the MIT license.

## Editions / 版本

| | Community（本仓库，MIT） | Pro | Team |
|---|:-:|:-:|:-:|
| 定位钉（macOS / Windows / Linux / 网页），bug / change / question 类型 | ✅ | ✅ | ✅ |
| 复制 JSON + handoff 规则给 agent | ✅ | ✅ | ✅ |
| CLI + MCP 服务器（`pins` / `mark-fixed` / `handoff`） | ✅ | ✅ | ✅ |
| 中 / 英 / 越 界面、浏览器扩展 | ✅ | ✅ | ✅ |
| 箭头 / 方框 / 椭圆 / 聚光 / 文字标注 | | ✅ | ✅ |
| 改动范围检查 + 一键回退、记录页 + 逐颗撤回 | | ✅ | ✅ |
| agent 自动修复（Claude / Codex / Cursor / Gemini / Kimi / pi） | | ✅ | ✅ |
| 发布评审、会话冲突检测 | | ✅ | ✅ |
| 语音备注、截图脱敏、步骤录制、前后对比验证、导出器、共享目录同步 | | ✅ | ✅ |
| 自托管团队服务端 + 看板 + 账号 + 席位 | | | ✅ |

Pro and Team are commercial builds. See https://dingcode-licenses.dingcode.workers.dev for pricing.

## Layout / 目录

| Path | What |
|---|---|
| `tools/dingcode/macos/` | Menu-bar app (Swift, AppKit, ScreenCaptureKit, Vision). Live overlay: the app underneath stays usable |
| `tools/dingcode/windows/` | Windows app (.NET 8, WPF). Live overlay, UI Automation anchors, same JSON contract |
| `tools/dingcode/linux/` | Linux session. X11 toolbar, optional grim / Tesseract / AT-SPI |
| `tools/dingcode/web/anno.js` | In-page pin layer. Pins anchor to DOM elements and follow scrolling. Localhost bridge to the desktop app |
| `tools/dingcode/extension/` | Browser extension that injects the page layer |
| `tools/dingcode/handoff.py`, `tools/dingcode/dingcode` | CLI and stdio MCP server. Python standard library only |
| `tools/dingcode/core/` | Note schema, label placement, paths, i18n |
| `skills/dingcode/` | Agent skill for agents without an MCP client |

## Build / 构建

- **macOS 14+**: `bash tools/dingcode/macos/build.sh` → `DingCode.app`. Needs Screen Recording permission.
- **Windows**: `dotnet build tools/dingcode/windows/DingCodeWin.csproj -c Release`. `Ctrl+Alt+A` starts a session.
- **Linux**: `python3 tools/dingcode/linux/dingcode_linux.py` (`--check` lists available helpers).
- **Web**: load `tools/dingcode/web/anno.js`, enable with `?anno=1`.
- **Tests**: `cd tools/dingcode && python3 -m unittest core.test_core handoff_test linux.test_linux`

The step-by-step guide is [tools/dingcode/docs/TUTORIAL.md](tools/dingcode/docs/TUTORIAL.md); the design is [tools/dingcode/ARCHITECTURE.md](tools/dingcode/ARCHITECTURE.md).

## Using it / 使用

`⌥⌘A` (macOS) or `Ctrl+Alt+A` (Windows) starts a session on the display under the pointer. Click to drop a pin, type a note, B / C / Q set the pin type. Esc writes the JSON note and a PNG and copies a handoff prompt to the clipboard.

```
python3 tools/dingcode/dingcode pins                # list pins
python3 tools/dingcode/dingcode prompt note.json    # build the handoff prompt
python3 tools/dingcode/dingcode mcp                 # stdio MCP server for your agent
```

Every clipboard export is a prompt: the handoff rules, then the JSON note. Override the rules per project in `.dingcode/handoff-rules.md`, or user-wide in `~/DingCode/handoff-rules.md`.

## Privacy

Everything stays on your machine. The macOS app listens on `127.0.0.1:8763` only, for the page bridge. The update check runs only when `DINGCODE_UPDATE=1`. No telemetry.

## JSON contract

Desktop notes use `schema: "dingcode-desktop-v1"`. `pins[].x_px` / `y_px` are screenshot pixels with a top-left origin, plus `window_nx` / `window_ny`, `ocr_nearby`, optional `note`, `window`, `page` (from the browser bridge), `pin_type` (`bug` | `change` | `question`) and `status` (`open` | `ai-fixed` | `confirmed`). Details in [ARCHITECTURE.md](tools/dingcode/ARCHITECTURE.md).

## License

MIT, see [LICENSE](LICENSE). DingCode Pro and Team are separate commercial products and are not part of this repository.
