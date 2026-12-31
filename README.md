# Extbox

小さな機能をまとめた拡張機能です。

## 機能一覧

| 機能 | 概要 |
| --- | --- |
| レイアウト編集 | Web ページ内の要素を移動、リサイズ、非表示にできます。好みの配置をプリセットとして保存し、サイトごとに自動復元できます。 |
| メディア保存 | ページ内の画像、動画、音声、字幕を選んで保存できます。 |

https://github.com/user-attachments/assets/b8922f9c-7381-4201-8de1-75926cd991f9

## Chrome 開発者モード

Chrome 148 以降で `bun install --frozen-lockfile` と `bun run build chrome` を実行し、`chrome://extensions` でデベロッパーモードを有効にして `dist/chrome` を読み込みます。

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
