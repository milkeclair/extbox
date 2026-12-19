#!/bin/bash

set -euo pipefail

version=$1
tag="v$version"
source_zip="extbox-$version-source.zip"
xpi="extbox-$version.xpi"

assets=$(gh release view "$tag" --json assets --jq '.assets[].name')
git archive --format=zip --output="$source_zip" HEAD
unzip -tq "$source_zip" >&2

if grep -Fxq "$xpi" <<< "$assets"; then
  gh release download "$tag" --pattern "$xpi"
  echo 'sign=false'
  exit 0
fi

# 審査が続いている間に再申請すると同じバージョンを二重に送信してしまう。
if grep -Fxq 'signing-pending.txt' <<< "$assets"; then
  echo "Check the submission in AMO. Attach the signed $xpi to the draft and retry." >&2
  echo "Remove signing-pending.txt only if AMO received no submission." >&2
  exit 1
fi

git rev-parse HEAD > signing-pending.txt
gh release upload "$tag" signing-pending.txt >&2
echo 'sign=true'
