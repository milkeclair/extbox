#!/bin/bash

set -euo pipefail

scenario=$1

scripts=$(cd "$(dirname "$0")" && pwd)
workspace=$(mktemp -d)
trap 'rm -rf "$workspace"' EXIT
cd "$workspace"

mkdir -p dist/firefox
echo '{"version":"0.1.0","browser_specific_settings":{"gecko":{"id":"test"}}}' > dist/firefox/manifest.json
echo fixture > extbox-0.1.0.xpi
echo source > extbox-0.1.0-source.zip
echo archive > extbox-0.1.0-chrome.zip
echo signature > extbox-0.1.0-chrome.zip.sig
for arch in amd64 arm64; do
  for file in "windows-$arch.exe" "macos-$arch.zip" "linux-$arch.zip"; do
    echo setup > "extbox-setup-$file"
  done
done
bash "$scripts/../distribution/generate.sh" 0.1.0

if [[ "$scenario" == checksums ]]; then
  sha256sum -c SHA256SUMS >/dev/null
  [[ $(wc -l < SHA256SUMS) -eq 10 ]]
  exit 0
fi

published_release=$2
verify_status=$3
published=false

if [[ "$scenario" == changed ]]; then
  echo changed >> extbox-0.1.0.xpi
fi

git() { echo test; }

waits=0
sleep() {
  [[ "$1" == 5 ]] || exit 1
  waits=$((waits + 1))
  echo waiting
}

gh() {
  case "$1 $2" in
    'release upload') ;;
    'release view') echo 1 ;;
    'release edit') published=true; echo published ;;
    'release verify')
      if [[ "$scenario" == other_tag ]]; then
        echo "no attestations for tag v0.0.9 (sha1:test)" >&2
        return 1
      fi
      if [[ "$scenario" == absent || ( "$scenario" == delayed && "$waits" -lt 6 ) ]]; then
        echo "no attestations for tag $3 (sha1:test)" >&2
        return 1
      fi
      echo verified
      return "$verify_status"
      ;;
    'api repos/milkeclair/extbox/releases/1')
      if [[ "$published" == true ]]; then
        echo "$published_release"
      else
        sha256sum extbox-0.1.0.xpi extbox-0.1.0-source.zip extbox-0.1.0-chrome.zip extbox-0.1.0-chrome.zip.sig extbox-setup-* SHA256SUMS |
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
