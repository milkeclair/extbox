#!/bin/bash

set -euo pipefail

scenario=$1

scripts=$(cd "$(dirname "$0")" && pwd)
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT
cd "$workspace"

mkdir dist
echo '{"version":"0.1.0","browser_specific_settings":{"gecko":{"id":"test"}}}' > dist/manifest.json
echo fixture > extbox-0.1.0.xpi
echo source > extbox-0.1.0-source.zip
bash "$scripts/../distribution/generate.sh" 0.1.0

if [[ "$scenario" == updates ]]; then
  sha256sum -c SHA256SUMS >/dev/null
  hash=$(sha256sum extbox-0.1.0.xpi | cut -d' ' -f1)
  jq -e --arg hash "sha256:$hash" '.addons.test.updates[0].update_hash == $hash' updates.json >/dev/null
  exit 0
fi

published_release=$2
verify_status=$3
published=false

if [[ "$scenario" == changed ]]; then
  echo changed >> updates.json
fi

git() { echo test; }

gh() {
  case "$1 $2" in
    'release upload') ;;
    'release view') echo 1 ;;
    'release edit') published=true; echo published ;;
    'release verify') echo verified; return "$verify_status" ;;
    'api repos/milkeclair/extbox/releases/1')
      if [[ "$published" == true ]]; then
        echo "$published_release"
      else
        sha256sum extbox-0.1.0.xpi extbox-0.1.0-source.zip updates.json SHA256SUMS |
          jq -Rn --arg scenario "$scenario" '{
          draft: true, target_commitish: "test", tag_name: "v0.1.0",
          assets: [inputs | split("  ") | {name: .[1], state: "uploaded", digest: ("sha256:" + .[0])}]
        }
        | if $scenario == "corrupt" then .assets[0].digest = "wrong"
          elif $scenario == "missing" then .assets |= .[1:]
          else . end'
      fi
      ;;
    *) return 1 ;;
  esac
}

source "$scripts/publish.sh" 0.1.0
