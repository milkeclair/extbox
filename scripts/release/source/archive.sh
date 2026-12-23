#!/bin/bash

set -euo pipefail

version=$1
tag="v$version"
source_zip="extbox-$version-source.zip"

# XPI の添付だけでは Mozilla の署名や同じバージョンへのソース提出を確認できない。
if ! assets=$(gh release view "$tag" --json assets --jq '.assets[].name' 2>/dev/null); then
  echo "Cannot check draft assets. Signing stopped." >&2
  exit 1
fi

if [[ -n "$assets" ]]; then
  echo "Draft already has assets. Automatic signing and publication stopped." >&2
  echo "Check the previous run. Re-run failed policy or mirror jobs only after verifying the AMO submission." >&2
  echo "Clear the pending marker only after confirming no submission was made." >&2
  exit 1
fi

git archive --format=zip --output="$source_zip" HEAD
unzip -tq "$source_zip"
