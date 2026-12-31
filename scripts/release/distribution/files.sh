#!/bin/bash

# チェックサムと公開前の検証で同じ配布物を対象にする。
release_files() {
  local version=$1 arch
  packages=("extbox-$version.xpi" "extbox-$version-source.zip")
  uploads=("extbox-$version-chrome.zip" "extbox-$version-chrome.zip.sig")
  for arch in arm64 amd64; do
    uploads+=("extbox-setup-windows-$arch.exe" "extbox-setup-macos-$arch.zip" "extbox-setup-linux-$arch.zip")
  done
}
