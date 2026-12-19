#!/bin/bash

set -euo pipefail

version=$1
tag="v$version"
commit=$(git rev-parse HEAD)

gh release upload "$tag" updates.json SHA256SUMS --clobber
draft=$(gh release view "$tag" --json databaseId --jq .databaseId)
endpoint="repos/milkeclair/extbox/releases/$draft"

# 公開後に差し替えられないため、下書きの全ファイルを GitHub 側のハッシュと照合する。
release=$(gh api "$endpoint")
jq -e --arg sha "$commit" --arg tag "$tag" '
  .draft and .target_commitish == $sha and .tag_name == $tag and (.assets | length == 4)
' <<< "$release" >/dev/null

for file in "extbox-$version.xpi" "extbox-$version-source.zip" updates.json SHA256SUMS; do
  digest=$(sha256sum "$file" | cut -d' ' -f1)
  jq -e --arg file "$file" --arg digest "sha256:$digest" '
    any(.assets[]; .name == $file and .state == "uploaded" and .digest == $digest)
  ' <<< "$release" >/dev/null
done

gh release edit "$tag" --draft=false --latest
gh api "$endpoint" | jq -e '.immutable and (.draft == false)'
gh release verify "$tag"
