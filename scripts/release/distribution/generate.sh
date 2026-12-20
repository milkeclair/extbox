#!/bin/bash

set -euo pipefail

version=$1
xpi="extbox-$version.xpi"
downloads="https://github.com/milkeclair/extbox/releases/download/v$version"

sha256sum "$xpi" "extbox-$version-source.zip" > SHA256SUMS
read -r digest _ < SHA256SUMS

jq -e --arg link "$downloads/$xpi" --arg hash "sha256:$digest" --arg version "$version" '
  select(.version == $version)
  | .browser_specific_settings.gecko
  | {addons: {(.id): {updates: [{
      version: $version,
      update_link: $link,
      update_hash: $hash,
      applications: {gecko: {strict_min_version: .strict_min_version}}
  }]}}}
' dist/manifest.json > updates.json

sha256sum updates.json >> SHA256SUMS
