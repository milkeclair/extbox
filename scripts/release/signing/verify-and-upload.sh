#!/bin/bash

set -euo pipefail
export LC_ALL=C

version=$1
tag="v$version"
xpi="extbox-$version.xpi"
packages=("${2:?Missing signing directory}"/*.xpi)
if [[ ${#packages[@]} != 1 || ! -s "${packages[0]}" || -e "$xpi" ]]; then
  echo "Expected one fresh XPI. Draft remains blocked." >&2
  exit 1
fi

# プロセス置換では一覧生成の失敗を見落とすため、比較前に各コマンドの成功を確認する。
package=${packages[0]}
files=$(cd dist/firefox && find . -type f | cut -c3-)
entries=$(unzip -Z1 "$package" | sort)

# Mozilla Autograph の JAR 署名と、使用時に必ず対になる COSE 署名だけを許可する。
metadata=(META-INF/manifest.mf META-INF/mozilla.sf META-INF/mozilla.rsa)
if grep -Fxq 'META-INF/cose.sig' <<< "$entries"; then
  metadata+=(META-INF/cose.manifest META-INF/cose.sig)
fi
expected=$(printf '%s\n' "$files" "${metadata[@]}" | sort)
if [[ -z "$files" || "$entries" != "$expected" ]]; then
  echo "Unexpected XPI file list. Draft remains blocked." >&2
  exit 1
fi

mismatch() {
  echo "XPI contents could not be verified. Check AMO before retrying." >&2
  exit 1
}

for name in "${metadata[@]}"; do
  unzip -p "$package" "$name" | wc -c | grep -q '[1-9]' || mismatch
done
while IFS= read -r name; do
  unzip -p "$package" "$name" | cmp -s - "dist/firefox/$name" || mismatch
done <<< "$files"

mv "$package" "$xpi"
if ! gh release upload "$tag" "$xpi" "extbox-$version-source.zip" >/dev/null 2>&1 ||
   ! gh release delete-asset "$tag" signing-pending.txt --yes >/dev/null 2>&1; then
  echo "Draft save incomplete. Check AMO and draft assets before proceeding." >&2
  exit 1
fi
