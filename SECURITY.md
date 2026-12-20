# Security Policy

## Supported Versions

Security fixes are shipped on the latest release of the `main` branch (`v0.1.x`).

| Version | Supported |
| :--- | :---: |
| `0.1.x` (latest) | ✅ |
| `< 0.1.0` | ❌ |

## Security Architecture Highlights

- **100% Local-First**: On-device OCR (`Apple Vision` / `Windows OCR` / `Tesseract`), strictly `127.0.0.1` loopback HTTP bridge with strict origin allowlist, and zero telemetry.
- **Prompt-Injection Isolation**: Screen-captured text (`ocr_nearby`, `window.title`, `page`) is explicitly isolated as untrusted data, separate from user intent (`pins[].note`).
- **Offline Licensing**: Commercial Pro keys (`DC2`) verify locally via Ed25519 with zero phone-home DRM.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, email **`support@dingkit.dev`** with:
1. Affected component (`macos/`, `windows/`, `linux/`, `web/anno.js`, `extension/`, or `dingcode mcp`).
2. Steps to reproduce or a minimal proof of concept.
3. Impact assessment.

We acknowledge security reports within **48 hours** and aim to release a verified patch within **7 days** for confirmed high-severity issues.
