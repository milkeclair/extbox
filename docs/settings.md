# 設定とショートカット

`--settings` で生成した `feature.ts` の `settings` に初期値を定義します。使える値は真偽値、文字列、有限の数値です。

`Settings.tsx` と `Popup.tsx` では `panelSettings(feature, props)` で設定を読み書きします。`update` は指定した項目だけを同期ストレージに保存します。

## ショートカット

| 適用範囲 | 定義方法 |
| --- | --- |
| ブラウザ | `action.command: true` で割り当てを有効化。初期値は `action.shortcut`、追加の操作は `commands` に指定 |
| [ページ内](content.md) | `settings.pageKey` を文字列で定義し、`ShortcutInput` と `setup` の `onShortcut` で同じ設定名を使う |

```ts
onShortcut({ setting: "pageKey", onPress: () => window.scrollTo({ top: 0 }) });
```

Mac の ⌘ は Ctrl として保存します。機能設定とキー割り当ては同期・バックアップの対象です。権限と端末別の停止状態は端末ごとに管理します。
