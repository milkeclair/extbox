# Extbox

小さな機能をまとめた拡張機能です。

## 機能一覧

| 機能 | 概要 |
| --- | --- |
| レイアウト編集 | Web ページ内の要素を移動、リサイズ、非表示にできます。好みの配置をプリセットとして保存し、サイトごとに自動復元できます。 |
| メディア保存 | ページ内の画像、動画、音声、字幕を選んで保存できます。 |

https://github.com/user-attachments/assets/b8922f9c-7381-4201-8de1-75926cd991f9

## Chrome 開発者モード

Chrome 148 以降が対象です。自動更新を使う場合は Bun と Go 1.25 以降で初回だけ次を実行します。

```sh
bun install --frozen-lockfile
bun run build chrome
cd native/updater
go run . install ../../dist/chrome
```

`chrome://extensions` でデベロッパーモードを有効にし、最後に表示された `current` フォルダを読み込みます。更新を使わず開発する場合は `dist/chrome` を直接読み込めます。

起動時と6時間ごとに公開版を確認します。更新プログラムは署名と拡張IDを照合し、編集中・保存中は更新を延期します。前の版は `current` と同じ場所の `previous` に残ります。

ページ内ショートカットにはサイトへのアクセス許可が必要です。配信保存中は元のタブを開いたままにしてください。配信元がページからの取得を許可していない場合は保存できません。

## Firefox インストール

[Firefox Add-ons](https://addons.mozilla.org/ja/firefox/addon/extbox/) 

[GitHub Releases](https://github.com/milkeclair/extbox/releases/latest) 

[プライバシーポリシー](PRIVACY.md)

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

## Reviewer build

Use Ubuntu 24.04 x86-64 with Bash, curl and unzip. Run these commands from the extracted source root. Skip the first two lines if [Bun 1.5.0](https://bun.sh/docs/installation) is already on your PATH.

```sh
curl -fsSL https://bun.com/install | bash -s "bun-v1.5.0"
export PATH="$HOME/.bun/bin:$PATH"
bun --version
bun install --frozen-lockfile
bun run build
```

Compare the contents of `dist/firefox/` with the unsigned extension. The build needs npm registry access for dependencies. No signing credentials are required.
