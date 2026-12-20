#!/bin/bash

set +x
set -euo pipefail

version=$1
tag="v$version"
source_zip="extbox-$version-source.zip"

# 各 CLI にはその操作で使う認証情報だけを渡す。
export -n GH_TOKEN WEB_EXT_API_KEY WEB_EXT_API_SECRET
: "${GITHUB_OUTPUT:?Missing step output}"
: "${GH_TOKEN:?Missing GitHub token}"
: "${WEB_EXT_API_KEY:?Missing AMO issuer}"
: "${WEB_EXT_API_SECRET:?Missing AMO secret}"

stop() {
  echo "$1" >&2
  exit 1
}

# 署名処理の入力と出力を実行ごとに分け、管理ファイルや以前の XPI の混入を防ぐ。
workspace=$(mktemp -d "$RUNNER_TEMP/extbox.XXXXXXXX")
trap 'rm -rf "$workspace"' EXIT
cp -R dist "$workspace/input"
if ! tool_version=$(bunx web-ext@10.10.0 --version 2>/dev/null) || [[ "$tool_version" != 10.10.0 ]]; then
  stop "Local web-ext preparation failed before submission."
fi

# 起動後はエラー文言から未申請と推測せず、保存が完了するまで再実行を止める。
git rev-parse HEAD > signing-pending.txt
GH_TOKEN="$GH_TOKEN" gh release upload "$tag" signing-pending.txt >/dev/null 2>&1 ||
  stop "Cannot reserve the draft. Check its state before retrying."

if ! WEB_EXT_API_KEY="$WEB_EXT_API_KEY" WEB_EXT_API_SECRET="$WEB_EXT_API_SECRET" \
    bunx --no-install web-ext@10.10.0 sign --channel unlisted --source-dir "$workspace/input" \
      --upload-source-code "$source_zip" --artifacts-dir "$workspace/signed" --approval-timeout 1800000 \
      >/dev/null 2>&1; then
  stop "Signing or source submission unconfirmed. Check AMO before retrying. Draft remains blocked."
fi

# 署名とソース提出が成功した実行だけが次のステップに出力先を渡す。
echo "signed=$workspace/signed" >> "$GITHUB_OUTPUT"
trap - EXIT
