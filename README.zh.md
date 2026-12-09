# DingCode（简体中文）

**在屏幕上点一下，精准告诉 Claude Code / Cursor / Codex 要改哪个界面元素——不再反复贴整屏截图烧 Token，防止 AI 顺手乱改无关代码，改坏支持一键退档。**

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong> · <a href="https://dingkit.dev">浏览器免装体验</a> · <a href="https://dingcode.dingkit.dev/beta">🎉 30 天全版本免费公测（Pro &amp; 团队版）</a> · <a href="https://dingcode.dingkit.dev/feedback">💬 提交反馈</a> · <a href="https://youtu.be/j9uU4491WQ0">22 秒演示视频</a> · <a href="https://github.com/hoverwr-bit/DingCode/releases/tag/v0.1.2">v0.1.2</a>
</p>

> **🎉 30 天全版本免费公测已开放（基础版 · Pro · 团队版 5 席位）** — 前往 **[dingcode.dingkit.dev/beta](https://dingcode.dingkit.dev/beta)** 填邮箱立领 **30 天 Pro** 或 **30 天 Team 团队版（5 个开发席位 + QA/PM 免费不限）** 离线体验密钥（无需绑卡、无需转发，到期自动回退免费社区版）。欢迎在 **[dingcode.dingkit.dev/feedback](https://dingcode.dingkit.dev/feedback)** 告诉我们任何 Bug 或想要的新功能！

<p align="center">
  <a href="https://dingkit.dev">
    <img src="https://dingkit.dev/demo-dingcode.gif" alt="在屏幕上点一下即可把精确坐标、本地 OCR 和 DOM 选择器（约 96 tokens）发给 Claude Code 或 Cursor，告别反复贴截图和 AI 乱改代码" width="720" />
  </a>
</p>

用 AI 改前端或桌面界面时，最烦的三件事往往同时发生：
1. **靠打字描述位置说不清楚**（“把搜索框右边第二个按钮往下挪一点”），AI 经常找错组件；
2. **每次截全屏喂给 AI 又慢又烧 Token**，几轮对话上下文就爆了；
3. **AI 经常顺手乱改无关代码**，改坏了还得手动翻 Git 恢复。

**DingCode** 一次解决这三个痛点：在任意浏览器、Figma、原生桌面软件或内网 ERP 上按 `⌥⌘A`（Windows 为 `Ctrl+Alt+A`），直接点在出问题的元素上写一句备注，DingCode 自动把**精确像素坐标、周边本地 OCR 文字、窗口进程信息、网页 DOM 选择器与 React/Vue/Svelte 源码行号**打包发给 AI——**默认不传大图截图（约 ~96 tokens）**，并自动附带防乱改范围约束与防提示词注入围栏。

macOS 原生 Swift + AppKit 仅 **885 KB**（Apple Developer ID 公证），同步支持 Windows 原生 WPF、Linux 与 Chrome/Edge 扩展，内置零依赖 Python 标准库 MCP Server（`dingcode mcp`），通吃 **Claude Code、Cursor、OpenAI Codex CLI、Gemini CLI、Windsurf、Antigravity 与 Kimi CLI**。

---

## 快速安装（macOS 公证版，885 KB）

```bash
brew install --cask hoverwr-bit/tap/dingcode
```

- 浏览器免安装交互沙盒：**[dingkit.dev](https://dingkit.dev)**
- 下载 macOS / Windows / CLI 与 Team 商业包：**[dingcode.dingkit.dev/download](https://dingcode.dingkit.dev/download)**

---

## 为什么比「直接贴截图」或「IDE 内置评论」更省、更准？

| 方式 | Token / 上下文消耗 | 定位准不准 | 能不能防 AI 乱改无关代码 | 跨应用 / 非开发者能不能用 |
| :--- | :--- | :--- | :--- | :--- |
| **直接粘贴整屏 PNG 截图** | 极高（base64 图片每轮重复占上下文） | AI 靠看图猜位置 | 不能，经常顺手重构周边代码 | 手动截屏拖拽 |
| **IDE 侧边栏评论 / DevTools MCP** | 低 | 仅限单一编辑器内嵌网页 | 绑定单一 IDE | 只能改网页，且必须装 IDE |
| **DingCode（默认模式）** | **极省（约 96 tokens，默认关截图）** | **精确坐标 + 端侧 OCR + DOM + 源码行号** | **内置 5 条最小改动规则 + Pro 改前快照一键退档** | **系统级全支持：浏览器、Figma、桌面 App、内网 ERP** |

---

## 零依赖内置 MCP Server（`dingcode mcp`）

可直接复制到剪贴板粘贴给任意 AI，也可以接入内置纯 Python 标准库 stdio MCP Server（**零 `pip install` 依赖**）：

```json
{
  "mcpServers": {
    "dingcode": {
      "command": "python3",
      "args": ["/path/to/tools/dingcode/dingcode", "mcp"]
    }
  }
}
```

- **社区版 MCP 工具**：`dingcode_handoff`、`dingcode_list_pins`、`dingcode_mark_fixed`
- **Pro / Team MCP 工具**：`dingcode_scope_check`、`dingcode_reject`、`dingcode_team_inbox`、`dingcode_team_batch_pull`、`dingcode_team_batch_done`

---

## 版本对比

本开源仓库为 **DingCode Community（MIT 开源免费）**；商业版 **Pro** 与 **Team** 详见 **[dingcode.dingkit.dev](https://dingcode.dingkit.dev)**。

| 能力 | Community（MIT 开源） | Pro（$19 买断） | Team（$9 / 开发席位） |
| :--- | :---: | :---: | :---: |
| 屏幕直接点选落钉（`⌥⌘A` / `Ctrl+Alt+A`），`bug` / `change` / `question` 分类 | ✅ | ✅ | ✅ |
| 极简 ~96 tokens JSON + 防乱改规则一键复制（默认关截图） | ✅ | ✅ | ✅ |
| 纯标准库 CLI + stdio MCP 服务器（`pins` / `mark-fixed` / `handoff`） | ✅ | ✅ | ✅ |
| 中 / 英 / 越三语界面 + Chrome/Edge DOM 锚点扩展 | ✅ | ✅ | ✅ |
| 箭头 / 方框 / 椭圆 / 聚光灯 / 文字标注 | | ✅ | ✅ |
| 改动范围检查 + 本地工作台（`/app/`）Diff 查看与**一键退档** | | ✅ | ✅ |
| 直推 AI CLI 自动修复（Claude Code / Codex / Cursor / Gemini / Kimi / Pi） | | ✅ | ✅ |
| 本地端侧 OCR 敏感信息自动打码（邮箱、手机号、订单号、金额、人脸） | | ✅ | ✅ |
| 语音钉（本地 `whisper.cpp`）、SOP 步骤录制、改前后对比图、GitHub 导出 | | ✅ | ✅ |
| 自托管团队服务端、可视化钉标看板、`DCT1` / `dingcode://` 一键加入 | | | ✅ |
| 多开发者 MCP 批次拉取与本地退档、QA 复核通过/打回闭环、**QA/PM 提单复核免费** | | | ✅ |

---

## 常见问题（FAQ）

- **Claude Code / Cursor 改前端 UI 时老是顺手乱改无关代码怎么办？**
  DingCode 每颗钉都会锁定目标元素（源码 `file:line` / DOM 选择器 / 周边 OCR 文字），并前置 5 条最小改动范围约束。Pro 版进一步提供 `dingcode scope` 越界检查，以及改前自动快照——改坏了在本地 `/app/` 工作台一键整轮退档。
- **怎么不靠打字也不贴全屏截图，直接告诉 AI 要改页面哪个按钮？**
  按 `⌥⌘A`（Windows 按 `Ctrl+Alt+A`）直接点在那个按钮上写一句要求即可。默认不发大图（仅约 96 tokens 的结构化定位数据），既省额度又精准；确实需要看视觉布局时也可单次开启截图。
- **改的不是网页（比如 macOS/Windows 原生桌面软件、Figma、内网 ERP）能用吗？**
  可以。DingCode 是系统级全局覆盖层，不依赖浏览器或特定 IDE，任何屏幕上可见的窗口都能落钉识别。
- **测试（QA）或产品经理（PM）不会写代码、没买 IDE/Pro，怎么直接把 UI 问题交给开发和 AI？**
  使用 DingCode Team 自托管版（仅按开发者席位计费，QA/PM 协作者免费），点一下主负责人发的 `DCT1` / `dingcode://` 链接即可加入团队，默认开启本地脱敏上报到看板；开发一键拉取合并批次给 AI 修完后，QA 在看板对比改前改后一键通过或打回。
- **会上传隐私数据或强制订阅吗？**
  不会。OCR 完全在本地运行，零遥测；Community 为 MIT 开源，Pro 为 $19 一次性买断离线签名密钥（`DC2`）。

---

## 更多文档

- 双语完整教程：[tools/dingcode/docs/TUTORIAL.md](tools/dingcode/docs/TUTORIAL.md)
- 架构与 JSON 协议说明：[tools/dingcode/ARCHITECTURE.md](tools/dingcode/ARCHITECTURE.md)
- 英文主文档：[README.md](README.md)
