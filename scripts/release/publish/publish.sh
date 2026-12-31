#!/bin/bash

set -euo pipefail

version=$1
tag="v$version"
commit=$(git rev-parse HEAD)

source "$(dirname "${BASH_SOURCE[0]}")/../distribution/files.sh"
release_files "$version"
gh release upload "$tag" "${uploads[@]}" SHA256SUMS
assets=("${packages[@]}" "${uploads[@]}" SHA256SUMS)
draft=$(gh release view "$tag" --json databaseId --jq .databaseId)
endpoint="repos/milkeclair/extbox/releases/$draft"

# 公開前に下書きの全ファイルを GitHub 側のハッシュと照合する。
release=$(gh api "$endpoint")
jq -e --arg sha "$commit" --arg tag "$tag" --argjson count "${#assets[@]}" '
  .draft and .target_commitish == $sha and .tag_name == $tag and (.assets | length == $count)
' <<< "$release" >/dev/null

checksums=$(cat SHA256SUMS && sha256sum SHA256SUMS)
for file in "${assets[@]}"; do
  digest=$(awk -v name="$file" '$2 == name {print $1}' <<< "$checksums")
  [[ -n "$digest" ]]
  jq -e --arg file "$file" --arg digest "sha256:$digest" '
    any(.assets[]; .name == $file and .state == "uploaded" and .digest == $digest)
  ' <<< "$release" >/dev/null
done

gh release edit "$tag" --draft=false --latest
published=$(gh api "$endpoint")
jq -e '.draft == false' <<< "$published" >/dev/null

# 公開直後は対象タグの証明が API にまだ反映されていないことがある。
verify_release() {
  local remaining=6 interval=5 output code
  local pending="no attestations for tag $tag (sha1:$commit)"

  while true; do
    if output=$(gh release verify "$tag" 2>&1); then
      printf '%s\n' "$output"
      return 0
    else
      code=$?
    fi

    if [[ "$code" -ne 1 || "$output" != "$pending" || "$remaining" -eq 0 ]]; then
      printf '%s\n' "$output" >&2
      return "$code"
    fi

    remaining=$((remaining - 1))
    sleep "$interval"
  done
}

# GitHub がリリース証明を自動生成するのは immutable な公開物だけ。
if jq -e '.immutable == true' <<< "$published" >/dev/null; then
  verify_release
elif ! jq -e '.immutable == false' <<< "$published" >/dev/null; then
  echo "::warning::Release published. Immutable status unknown. Release attestation was not verified." >&2
fi
