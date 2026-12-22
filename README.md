# Extbox

Firefox 用の小さな機能をまとめて管理する拡張機能です。

## インストール

初回公開後、[GitHub Releases](https://github.com/milkeclair/extbox/releases/latest) から署名済みの `extbox-<バージョン>.xpi` をダウンロードします。

- **デスクトップ版 Firefox 140 以降** — `about:addons` の歯車から「ファイルからアドオンをインストール」を選び、XPI を開きます。
- **Android 版 Firefox 142 以降** — 設定の「Firefox について」でロゴをすばやく5回タップし、設定に戻って「ファイルから拡張機能をインストール」を選びます。[Mozilla の手順](https://extensionworkshop.com/documentation/publish/install-self-distributed/)

追加後、Extbox の設定で「レイアウト編集」を有効にします。プライベートウィンドウでは動作しません。Android 版では右クリックメニュー、ブラウザーのショートカット、端末間の同期は利用できません。

[プライバシーポリシー](PRIVACY.md)

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

[ページ操作](docs/content.md) · [設定とショートカット](docs/settings.md)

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
