# 機能固有の設定

```sh
bun run create-feature reader --settings --popup --command
```

`src/features/reader` に生成された `feature.ts` の `settings` に初期値を置きます。真偽値・文字列・有限の数値を使えます。選択肢は文字列で保存し、範囲や選択肢の制約は機能側で扱います。

```ts
import { defineFeature } from "../../core/feature/defineFeature";

export default defineFeature({
  name: "ページを開く",
  description: "指定した文字を含む URL を新しいタブで開きます。",
  settings: { background: false, keyword: "", pageKey: "" },
  action: {
    title: "別のタブで開く",
    command: true,
    async run(url, options) {
      if (url.includes(options.keyword)) {
        await browser.tabs.create({ url, active: !options.background });
      }
    },
  },
});
```

## 設定画面とポップアップ

`Settings.tsx` は有効な機能のカードに表示されます。`Popup.tsx` は現在のサイトで利用できる機能のポップアップに表示されます。生成時の `Popup.tsx` は設定パネルを再利用します。よく使う操作だけを出す場合は独自のコンポーネントに差し替えます。

```tsx
import { Switch } from "../../ui/components/Switch";
import { SettingRow } from "../../ui/components/SettingRow";
import { TextInput } from "../../ui/components/TextInput";
import { useFeatureSettings } from "../../ui/hooks/useFeatureSettings";
import feature from "./feature";

export default function Settings() {
  const { settings, update } = useFeatureSettings(feature);

  return (
    <>
      <SettingRow label="バックグラウンドで開く">
        <Switch label="バックグラウンドで開く" checked={settings.background}
          onChange={(background) => update({ background })} />
      </SettingRow>
      <SettingRow label="URL に含む文字">
        <TextInput label="URL に含む文字" value={settings.keyword}
          onChange={(keyword) => update({ keyword })} />
      </SettingRow>
    </>
  );
}
```

`NumberInput` は `value` と `onChange` に数値を使います。`Select` では `event.currentTarget.value` を渡します。

`update` は指定した項目だけを Firefox の同期ストレージへ書き込みます。同じ Mozilla アカウントでアドオンの同期を有効にし、同じ拡張機能 ID の Extbox を使用してください。同期には時間がかかります。バックアップには機能設定とキー割り当てが含まれます。端末別の停止と権限は端末ごとに管理します。

## ブラウザのショートカット

`action.command: true` でショートカット欄が表示されます。入力欄を選んでキーを押し、「解除」で割り当てを消します。初期値を付ける場合は `action.shortcut` に `"Alt+Shift+J"` などを指定します。追加の操作は機能定義の `commands` に並べます。

```ts
commands: {
  home: {
    title: "サイトのトップを開く",
    async run(url) {
      await browser.tabs.create({ url: new URL(url).origin });
    },
  },
},
```

Extbox の設定を起動時と同期時にブラウザへ反映します。割り当ては Extbox で変更してください。Mac の ⌘ は共通の Ctrl として保存します。OS や他の拡張機能が使うキーは動作しない場合があります。

## ページ内だけのショートカット

[ページ機能](content.md) の場合、`settings.pageKey` のような文字列の設定を用意し、パネルで `ShortcutInput` を使います。

```tsx
<ShortcutInput label="先頭へ" value={settings.pageKey}
  onChange={(pageKey) => update({ pageKey })} />
```

`content.ts` の `setup` で同じ設定名を指定します。入力欄や変換中のイベントは除外され、機能を停止すると監視が解除されます。

```ts
import { defineContent } from "../../core/feature/defineContent";

export default defineContent({
  setup({ onShortcut }) {
    onShortcut({
      setting: "pageKey",
      onPress() {
        window.scrollTo({ top: 0 });
      },
    });
  },
});
```
