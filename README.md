# Extbox

小さな機能をまとめた拡張機能です。

## 機能一覧

| 機能 | 概要 |
| --- | --- |
| レイアウト編集 | Web ページ内の要素を移動、リサイズ、非表示にできます。好みの配置をプリセットとして保存し、サイトごとに自動復元できます。 |

https://github.com/user-attachments/assets/b8922f9c-7381-4201-8de1-75926cd991f9

## インストール

初回公開後、[Firefox Add-ons](https://addons.mozilla.org/ja/firefox/addon/extbox/) からインストールできます。

[GitHub Releases](https://github.com/milkeclair/extbox/releases/latest) でも同じ署名済み XPI を配布します。どちらからインストールしても更新は Firefox Add-ons から届きます。

[プライバシーポリシー](PRIVACY.md)

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

[ページ操作](docs/content.md) 

[設定とショートカット](docs/settings.md)

## Reviewer build

Use Ubuntu 24.04 x86-64 with Bash, curl and unzip. Run these commands from the extracted source root. Skip the first two lines if [Bun 1.5.0](https://bun.sh/docs/installation) is already on your PATH.

```sh
curl -fsSL https://bun.com/install | bash -s "bun-v1.5.0"
export PATH="$HOME/.bun/bin:$PATH"
bun --version
bun install --frozen-lockfile
bun run build
```

Compare the contents of `dist/` with the unsigned extension. The build needs npm registry access for dependencies. No signing credentials are required.
