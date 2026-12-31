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
      archive) zip -q extbox-0.1.0-source.zip dist/firefox/manifest.json ;;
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
  curl)
    [[ -z "${GH_TOKEN:-}${WEB_EXT_API_KEY:-}${WEB_EXT_API_SECRET:-}" ]] || { touch exposure; exit 1; }
    url="https://addons.mozilla.org/firefox/downloads/file/1/extbox.xpi"
    if [[ "$*" == *" --output signed/extbox.xpi $url" ]]; then
      cp approved.xpi signed/extbox.xpi
      if [[ "$SCENARIO" == wrong_hash ]]; then echo changed >> signed/extbox.xpi; fi
      if [[ "$SCENARIO" == multiple ]]; then cp approved.xpi signed/second.xpi; fi
      exit 0
    fi
    [[ "$*" == *"https://addons.mozilla.org/api/v5/addons/addon/sample%40example.org/versions/0.1.0/" ]]
    version=0.1.0 channel=listed status=public
    case "$SCENARIO" in
      no_xpi) exit 22 ;;
      pending) status=unreviewed ;;
      wrong_version) version=0.1.1 ;;
      wrong_channel) channel=unlisted ;;
    esac
    digest=$(sha256sum approved.xpi | cut -d' ' -f1)
    printf '{"version":"%s","channel":"%s","file":{"status":"%s","url":"%s","hash":"sha256:%s"}}\n' "$version" "$channel" "$status" "$url" "$digest"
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
    --amo-metadata) metadata=$2; shift ;;
    --approval-timeout) timeout=$2; shift ;;
    --upload-source-code) source_zip=$2; shift ;;
    --channel) channel=$2; shift ;;
  esac
  shift
done

[[ "$channel" == listed && -s "$source_zip" && "$metadata" == scripts/release/amo/listing.json && "$timeout" == 0 ]] || exit 1
echo upload >> attempts
echo "private-output-$WEB_EXT_API_KEY"

if [[ "$SCENARIO" == no_xpi ]]; then exit 0; fi

echo uploaded > "$input/.amo-upload-uuid"
output="$PWD"
mkdir -p "$input/META-INF"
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
zip -q "$output/approved.xpi" *.* META-INF/*

# XPI が残っていても、コマンドが失敗したら保存してはいけない。
if [[ "$SCENARIO" == sign_failed ]]; then
  echo "private-output-$WEB_EXT_API_SECRET" >&2
  exit 1
fi
