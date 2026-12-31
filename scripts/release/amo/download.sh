#!/bin/bash
set -euo pipefail

version=$1
id=$(jq -er --arg version "$version" 'select(.version == $version) | .browser_specific_settings.gecko.id | @uri' dist/firefox/manifest.json)
endpoint="https://addons.mozilla.org/api/v5/addons/addon/$id/versions/$version/"

# 未承認の版は公開 API に現れない。再申請せず、このジョブだけを再実行する。
if ! release=$(curl --fail --silent --show-error --retry 10 --retry-delay 60 --retry-all-errors --max-time 30 "$endpoint"); then
  echo "AMO version unavailable. Check the review status and re-run the failed job after publication." >&2
  exit 1
fi

url=$(jq -er --arg version "$version" '
  select(.version == $version and .channel == "listed" and .file.status == "public")
  | .file.url | select(startswith("https://addons.mozilla.org/firefox/downloads/file/"))
' <<< "$release")
digest=$(jq -er '.file.hash | select(test("^sha256:[0-9a-f]{64}$"))' <<< "$release")
mkdir signed
curl --fail --silent --show-error --location --proto '=https' --max-time 120 --output signed/extbox.xpi "$url"
printf '%s  %s\n' "${digest#sha256:}" signed/extbox.xpi | sha256sum -c -
