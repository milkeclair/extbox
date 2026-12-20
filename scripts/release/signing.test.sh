#!/bin/bash

set -euo pipefail

# テスト用ディレクトリの PATH にだけ配置し、プロセス間の環境変数も検査する。
case "${0##*/}" in
  unzip|find)
    "/usr/bin/${0##*/}" "$@"
    # 一覧を出力した後に終了コードだけが失敗するケース。
    if [[ "$SCENARIO" == find_failed && "$0" == */find ]] ||
       [[ "$SCENARIO" == unzip_failed && "$1" == -Z1 ]]; then
      exit 1
    fi
    exit 0
    ;;
  git)
    case "$1" in
      archive) zip -q extbox-0.1.0-source.zip dist/manifest.json ;;
      rev-parse) echo test ;;
      *) exit 1 ;;
    esac
    exit 0
    ;;
  gh)
    [[ -n "${GH_TOKEN:-}" && -z "${WEB_EXT_API_KEY:-}${WEB_EXT_API_SECRET:-}" ]] ||
      { touch exposure; exit 1; }
    echo "private-output-$GH_TOKEN" >&2
    case "$1 $2" in
      'release view') ls draft ;;
      'release upload')
        [[ "$SCENARIO" != reserve_failed ]] || exit 1
        shift 3
        for file in "$@"; do
          [[ "$SCENARIO" != save_failed || "$file" != *.zip ]] || exit 1
          [[ ! -e "draft/$file" ]] || exit 1
          cp "$file" draft/
        done
        ;;
      'release delete-asset')
        rm "draft/$4"
        ;;
      *) exit 1 ;;
    esac
    exit 0
    ;;
  bunx) ;;
  *) exit 1 ;;
esac

[[ -z "${GH_TOKEN:-}" ]] || { touch exposure; exit 1; }
if [[ " $* " != *" sign "* ]]; then
  [[ -z "${WEB_EXT_API_KEY:-}${WEB_EXT_API_SECRET:-}" ]] || { touch exposure; exit 1; }
  [[ "$SCENARIO" != unavailable ]] || exit 1
  echo "${1#web-ext@}"
  exit 0
fi

[[ -n "$WEB_EXT_API_KEY" && -n "$WEB_EXT_API_SECRET" && -f draft/signing-pending.txt ]] || exit 1
while [[ $# -gt 0 ]]; do
  case "$1" in
    --source-dir) input=$2; shift ;;
    --artifacts-dir) output=$2; shift ;;
    --upload-source-code) source_zip=$2; shift ;;
    --channel) channel=$2; shift ;;
  esac
  shift
done

[[ "$channel" == unlisted && -s "$source_zip" ]] || exit 1
echo upload >> attempts
echo "private-output-$WEB_EXT_API_KEY"

if [[ "$SCENARIO" == no_xpi ]]; then exit 0; fi

echo uploaded > "$input/.amo-upload-uuid"
mkdir -p "$output" "$input/META-INF"
cd "$input"
echo fixture > META-INF/mozilla.rsa
echo fixture > META-INF/mozilla.sf
echo fixture > META-INF/manifest.mf
case "$SCENARIO" in
  extra) echo extra > extra.txt ;;
  unknown_meta) echo extra > META-INF/extra.txt ;;
  missing_file) rm manifest.json ;;
  cose) echo fixture > META-INF/cose.manifest; echo fixture > META-INF/cose.sig ;;
  partial_cose) echo fixture > META-INF/cose.sig ;;
esac
if [[ "$SCENARIO" == empty_signature ]]; then
  : > META-INF/mozilla.rsa
fi
if [[ "$SCENARIO" == changed ]]; then
  echo changed > manifest.json
fi
zip -q "$output/test.xpi" *.* META-INF/*

# XPI が残っていても、コマンドが失敗したら保存してはいけない。
if [[ "$SCENARIO" == sign_failed ]]; then
  echo "private-output-$WEB_EXT_API_SECRET" >&2
  exit 1
fi
if [[ "$SCENARIO" == multiple ]]; then
  cp "$output/test.xpi" "$output/second.xpi"
fi
