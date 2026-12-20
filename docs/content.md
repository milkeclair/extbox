# ページに機能を追加する

```sh
bun run create-feature site-tools --content --matches 'https://example.com/*'
```

生成先の `src/features/site-tools/content.tsx` で、`defineContent` に `css` と `setup` のどちらか、または両方を渡します。ビルド時に機能 ID と定義が結び付くので、機能側で `mount` を呼ぶ必要はありません。

## ページの CSS だけを変更する

生成した `content.tsx` を次の内容で置き換えます。JSX を使わない場合は `content.ts` に改名できます。どちらか一方だけを置いてください。

```ts
import { defineContent } from "../../core/feature/defineContent";
import css from "./page.css" with { type: "text" };

export default defineContent({ css });
```

同じディレクトリの `page.css` に、ページ上のセレクターをそのまま書きます。後から追加された要素にも適用されます。

```css
article .site-title {
  line-height: 1.6;
}
```

## 複数の場所に React UI を追加する

`content.tsx` の例です。UI ごとに Shadow DOM を作ります。生成された `content.module.css` や共通コンポーネントのスタイルはその中で使えます。

```tsx
import { defineContent } from "../../core/feature/defineContent";
import styles from "./content.module.css";

export default defineContent({
  setup({ insert, observe }) {
    insert({
      target: document.body,
      position: "beforeend",
      content: <div className={styles.container}>閲覧中</div>,
    });

    observe({
      selector: "article",
      onMatch(target) {
        return insert({
          target,
          position: "afterbegin",
          content: <button type="button" onClick={() => target.scrollIntoView()}>先頭へ</button>,
        });
      },
    });
  },
});
```

`position` は対象の直前、内側の先頭、内側の末尾、直後の順に `beforebegin`、`afterbegin`、`beforeend`、`afterend` です。

`observe` は最初に一致した要素と、後から DOM に追加された要素やその子孫に対して一度ずつ処理します。対象が取り除かれると、`onMatch` が返した解除関数を呼びます。URL や既存要素の属性だけが変わる場合は再判定しません。

## 解除と動作確認

- `insert`、`observe`、`addStyle({ css })` は個別に呼べる解除関数を返します。`addStyle` は条件に応じてページ用 CSS を追加するときに使えます。
- 機能を無効にすると、基盤が UI、監視、ページ用 CSS をまとめて解除します。イベントは `setup` で受け取った `signal` を `addEventListener` の第 3 引数に `{ signal }` として渡すと同時に解除できます。
- タイマーなど独自の後始末が必要な場合は、`setup` から `return { cleanup: () => clearInterval(timer) };` のように返します。

`bun run build` 後、Firefox の `about:debugging` から `dist/manifest.json` を一時的に読み込みます。機能を有効にして対象サイトへのアクセスを許可し、ページを再読み込みしてください。無効化は開いているページにも反映されます。
