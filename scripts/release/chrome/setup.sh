#!/bin/bash
set -euo pipefail

version=$1
output=$PWD
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT
cp -R native/updater "$workspace/host"
cp "extbox-$version-chrome.zip" "$workspace/host/payload/chrome.zip"
cp "extbox-$version-chrome.zip.sig" "$workspace/host/payload/chrome.zip.sig"

cd "$workspace/host"
export CGO_ENABLED=0
for arch in arm64 amd64; do
  GOOS=windows GOARCH="$arch" go build -trimpath -ldflags="-s -w -H=windowsgui" -o "$output/extbox-setup-windows-$arch.exe" .

  GOOS=linux GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$workspace/Extbox" .
  (cd "$workspace" && zip -q -X "$output/extbox-setup-linux-$arch.zip" Extbox)

  app="$workspace/$arch/Extbox.app/Contents"
  mkdir -p "$app/MacOS"
  GOOS=darwin GOARCH="$arch" go build -trimpath -ldflags="-s -w" -o "$app/MacOS/Extbox" .
  cat > "$app/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>Extbox</string>
  <key>CFBundleIdentifier</key><string>com.milkeclair.extbox.setup</string>
  <key>CFBundleName</key><string>Extbox</string>
  <key>LSUIElement</key><true/>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>$version</string>
  <key>CFBundleShortVersionString</key><string>$version</string>
</dict></plist>
PLIST
  archive="$output/extbox-setup-macos-$arch.zip"
  codesign --force --sign - "$workspace/$arch/Extbox.app"
  (cd "$workspace/$arch" && zip -q -X -r "$archive" Extbox.app)

  unzip -q "$archive" -d "$workspace/$arch/check"
  codesign --verify --strict "$workspace/$arch/check/Extbox.app"
done
