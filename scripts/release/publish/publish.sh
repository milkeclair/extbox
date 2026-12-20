#!/bin/bash

set -euo pipefail

version=$1
tag="v$version"
commit=$(git rev-parse HEAD)

gh release upload "$tag" updates.json SHA256SUMS
draft=$(gh release view "$tag" --json databaseId --jq .databaseId)
endpoint="repos/milkeclair/extbox/releases/$draft"

# 公開前に下書きの全ファイルを GitHub 側のハッシュと照合する。
release=$(gh api "$endpoint")
jq -e --arg sha "$commit" --arg tag "$tag" '
  .draft and .target_commitish == $sha and .tag_name == $tag and (.assets | length == 4)
' <<< "$release" >/dev/null

checksums=$(cat SHA256SUMS && sha256sum SHA256SUMS)
for file in "extbox-$version.xpi" "extbox-$version-source.zip" updates.json SHA256SUMS; do
  digest=$(awk -v name="$file" '$2 == name {print $1}' <<< "$checksums")
  [[ -n "$digest" ]]
  jq -e --arg file "$file" --arg digest "sha256:$digest" '
    any(.assets[]; .name == $file and .state == "uploaded" and .digest == $digest)
  ' <<< "$release" >/dev/null
done

gh release edit "$tag" --draft=false --latest
published=$(gh api "$endpoint")
jq -e '.draft == false' <<< "$published" >/dev/null

# GitHub がリリース証明を自動生成するのは immutable な公開物だけ。
if jq -e '.immutable == true' <<< "$published" >/dev/null; then
  gh release verify "$tag"
elif ! jq -e '.immutable == false' <<< "$published" >/dev/null; then
  echo "::warning::Release published. Immutable status unknown. Release attestation was not verified." >&2
fi
