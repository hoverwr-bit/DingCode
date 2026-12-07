#!/bin/bash
# DingCode 构建脚本:编译 → 组装 .app → 签名
# 用法:
#   bash tools/dingcode/macos/build.sh            # CI/打包用, 输出到当前目录 DingCode.app
#   bash tools/dingcode/macos/build.sh --install  # 本机日常开发唯一入口:直接安装到 /Applications/DingCode.app, 不在源码树残留副本
# 签名策略:优先本机 "Developer ID Application:" (固定 Team ID, 重编译永不丢屏幕录制授权),
#           其次 "DingCode Dev" / "DingAI Dev" / "AnnoOverlay Dev", 都没有时回退 ad-hoc
set -euo pipefail
cd "$(dirname "$0")"

INSTALL_MODE=0
for arg in "$@"; do
    case "$arg" in
        --install) INSTALL_MODE=1 ;;
    esac
done

# Swift 6 defaults the binary to the SDK (minos 28 on the current toolchain). Pin 14.0,
# matching LSMinimumSystemVersion, or LaunchServices refuses to open the app (-10825).
shopt -s nullglob
SWIFT_FILES=(*.swift)
if [ "${#SWIFT_FILES[@]}" -eq 0 ]; then
    echo "ERROR: no .swift files found" >&2
    exit 1
fi

EXTRA_FLAGS=()
CODESIGN_EXTRA=()

TMP_BIN="$(mktemp -t dingcode-bin.XXXXXX)"
trap 'rm -f "$TMP_BIN"' EXIT

swiftc -O -swift-version 5 -parse-as-library -target "$(uname -m)-apple-macos14.0" -o "$TMP_BIN" "${SWIFT_FILES[@]}" \
  -framework AppKit -framework AVFoundation -framework AudioToolbox -framework Carbon \
  -framework UserNotifications -framework Vision -framework ScreenCaptureKit -framework ApplicationServices \
  ${EXTRA_FLAGS[@]+"${EXTRA_FLAGS[@]}"}

if [ "$INSTALL_MODE" = "1" ]; then
    APP="/Applications/DingCode.app"
else
    APP="${DINGCODE_APP_OUT:-DingCode.app}"
fi

# 保留已有 AppIcon.icns(若有), 避免重编后图标丢失
TMP_ICON=""
if [ -f "$APP/Contents/Resources/AppIcon.icns" ]; then
    TMP_ICON="$(mktemp -t dingcode-icon.XXXXXX)"
    cp "$APP/Contents/Resources/AppIcon.icns" "$TMP_ICON"
fi

rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$TMP_BIN" "$APP/Contents/MacOS/DingCode"
chmod +x "$APP/Contents/MacOS/DingCode"
cp Info.plist "$APP/Contents/"
cp ../i18n/strings.json "$APP/Contents/Resources/strings.json"
if [ -n "$TMP_ICON" ] && [ -f "$TMP_ICON" ]; then
    cp "$TMP_ICON" "$APP/Contents/Resources/AppIcon.icns"
    rm -f "$TMP_ICON"
fi

# 优先使用 Developer ID Application 证书(固定 Team ID, 重编译不丢屏幕录制授权)
DEV_ID="$(security find-identity -v -p codesigning 2>/dev/null | sed -n 's/.*"\(Developer ID Application: [^"]*\)".*/\1/p' | head -n 1 || true)"
if [ -n "$DEV_ID" ] && [ "${DINGCODE_APPSTORE:-0}" != "1" ]; then
    DIRECT_ENT=()
    if [ -f "DingCode-direct.entitlements" ]; then
        DIRECT_ENT+=(--entitlements DingCode-direct.entitlements)
    fi
    codesign --force --options runtime --timestamp ${DIRECT_ENT[@]+"${DIRECT_ENT[@]}"} --sign "$DEV_ID" "$APP" >/dev/null 2>&1
    echo "OK: Developer ID 签名 ($DEV_ID) → $APP (身份固定, 重编译不丢授权)"
elif codesign --force ${CODESIGN_EXTRA[@]+"${CODESIGN_EXTRA[@]}"} --sign "DingCode Dev" "$APP" >/dev/null 2>&1; then
    echo "OK: 固定证书签名 → $APP (重编译不再丢授权)"
elif codesign --force ${CODESIGN_EXTRA[@]+"${CODESIGN_EXTRA[@]}"} --sign "DingAI Dev" "$APP" >/dev/null 2>&1; then
    echo "OK: 沿用 DingAI Dev 证书 → $APP (bundle id 变更后屏幕录制仍需重新授权)"
elif codesign --force ${CODESIGN_EXTRA[@]+"${CODESIGN_EXTRA[@]}"} --sign "AnnoOverlay Dev" "$APP" >/dev/null 2>&1; then
    echo "OK: 沿用 AnnoOverlay Dev 证书 → $APP (bundle id 变更后屏幕录制仍需重新授权)"
else
    codesign --force ${CODESIGN_EXTRA[@]+"${CODESIGN_EXTRA[@]}"} --sign - "$APP" >/dev/null 2>&1
    echo "OK: ad-hoc 签名 → $APP (提示:导入 Developer ID 或 DingCode Dev 证书后重跑可固定身份)"
fi

if [ "$INSTALL_MODE" = "1" ]; then
    pkill -x DingCode || true
    sleep 0.4
    open "$APP"
    echo "OK: 已重启唯一入口 $APP"
fi
