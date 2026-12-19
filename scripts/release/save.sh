#!/bin/bash

set -euo pipefail

version=$1
signed_now=$2
tag="v$version"
xpi="extbox-$version.xpi"

unzip -tq "$xpi"
unzip -Z1 "$xpi" | grep -Ei '^META-INF/mozilla\.rsa$' >/dev/null

# 手動で下書きに復旧した XPI も、署名部分を除く内容が今回のビルドと一致する必要がある。
diff -u <(cd dist && find . -type f | cut -c3- | sort) \
  <(unzip -Z1 "$xpi" | grep -Eiv '^META-INF/|/$' | sort)

for file in dist/*; do
  unzip -p "$xpi" "${file#dist/}" | cmp - "$file"
done

if [[ "$signed_now" == true ]]; then
  gh release upload "$tag" "$xpi"
fi

assets=$(gh release view "$tag" --json assets --jq '.assets[].name')
if grep -Fxq 'signing-pending.txt' <<< "$assets"; then
  gh release delete-asset "$tag" signing-pending.txt --yes
fi

gh release upload "$tag" "extbox-$version-source.zip" --clobber
