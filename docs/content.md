# ページ操作

`--content --matches 'https://example.com/*'` で生成した `content.tsx` に、`defineContent` で `css` と `setup` の片方または両方を指定します。

## ページの CSS

ページ全体に適用する CSS はテキストとして読み込みます。挿入した UI の Shadow DOM には CSS Modules を使います。

```ts
import { defineContent } from "@extension/content/define";
import css from "./page.css" with { type: "text" };

export default defineContent({ css });
```

## 後から追加される要素への挿入

`setup({ observe, insert })` 内で、`onMatch` から `insert` の解除関数を返すと、対象がページから消えたときに UI も取り除けます。

```tsx
observe({
  selector: "article",
  onMatch(target) {
    return insert({ target, position: "afterbegin", content: <span>閲覧中</span> });
  },
});
```

`observe` は既存の要素と追加された要素を対象にします。属性や URL だけの変更では再判定しません。

機能の停止時にイベントも解除するには、`setup` の `signal` を `addEventListener` に渡します。独自の後処理は `setup` から `{ cleanup }` を返します。
