#!/bin/bash

set -euo pipefail

version=$(jq -er '.version' package.json)
format='^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'
[[ "$version" =~ $format ]] || { echo "Invalid version: $version" >&2; exit 1; }
jq -e --arg version "$version" '.version == $version' dist/firefox/manifest.json >/dev/null

tag="v$version"
commit=$(git rev-parse HEAD)
repo="repos/milkeclair/extbox"

# 下書きのタグは公開時に作られる。既存タグに別のコミットを紐付けない。
gh api "$repo/git/matching-refs/tags/$tag" |
  jq -e --arg ref "refs/tags/$tag" 'all(.[]; .ref != $ref)' >/dev/null

releases=$(gh api --paginate --slurp "$repo/releases?per_page=100" | jq 'add // []')
previous=$(jq -r '.[] | select(.draft == false) | .tag_name' <<< "$releases")
if [[ -n "$previous" ]]; then
  latest=$(printf '%s\n' "$previous" "$tag" | sort -V | tail -1)
  [[ "$latest" == "$tag" ]] || { echo "Newer release exists: $latest" >&2; exit 1; }
fi

draft=$(jq -c --arg tag "$tag" '.[] | select(.tag_name == $tag)' <<< "$releases")
if [[ -n "$draft" ]]; then
  jq -e --arg sha "$commit" '.draft and .target_commitish == $sha' <<< "$draft" >/dev/null
else
  gh release create "$tag" --target "$commit" --draft --generate-notes >&2
fi

echo "version=$version"
