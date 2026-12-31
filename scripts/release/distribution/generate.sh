#!/bin/bash

set -euo pipefail

version=$1
xpi="extbox-$version.xpi"
sha256sum "$xpi" "extbox-$version-source.zip" "extbox-$version-chrome.zip" "extbox-$version-chrome.zip.sig" > SHA256SUMS
