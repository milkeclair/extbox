# Extbox

Firefox 用の小さな機能をまとめて管理する拡張機能です。

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

[ページ操作](docs/content.md) · [設定とショートカット](docs/settings.md)

Build on Ubuntu with Bun 1.5.0 from the repository root using `bun install --frozen-lockfile && bun run build`. Output goes to `dist/`.
