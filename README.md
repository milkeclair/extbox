# Extbox

Firefox 用の小さな機能をまとめて管理する拡張機能です。

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

[ページの CSS を変更する・UI を追加する](docs/content.md)
