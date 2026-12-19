#!/usr/bin/env bash
# Build a signed release Mac app and install it to /Applications.
# A stable signing identity keeps the Local Network permission across updates; ad hoc builds can lose it.
set -euo pipefail

cd "$(dirname "$0")/.."

APP_NAME="Rimokon Miru.app"
BUNDLE_ID="dev.brainerd.rimokonmiru"
DEST="/Applications/${APP_NAME}"
BUILT="${CARGO_TARGET_DIR:-src-tauri/target}/release/bundle/macos/${APP_NAME}"

export APPLE_SIGNING_IDENTITY="${APPLE_SIGNING_IDENTITY:-Apple Development}"

echo "▶ Building release Mac app…"
pnpm tauri build --bundles app

codesign --verify --deep --strict "${BUILT}"

if [ "$(osascript -e "application id \"${BUNDLE_ID}\" is running" 2>/dev/null || true)" = "true" ]; then
  echo "▶ Quitting the running app…"
  osascript -e "tell application id \"${BUNDLE_ID}\" to quit"
  sleep 2
fi

echo "▶ Installing to ${DEST}…"
rm -rf "${DEST}"
ditto "${BUILT}" "${DEST}"
echo "✅ Installed ${DEST}"
