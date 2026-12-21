# モジュールの配置

個別機能の入口は `src/features/<id>/` の `feature.ts`、`content.tsx`（または `content.ts`）、`Settings.tsx`、`Popup.tsx` です。必要なものだけ用意し、大きくなった処理は同じ機能の配下に分けます。表示・検索用の情報は `info`、対象サイトと追加権限は `access` にまとめます。バックグラウンドの処理は機能定義から参照します。

- `app/background` で起動、設定反映、機能のライフサイクル、スクリプト登録を管理します。
- `app/view` の App と useSettings が設定画面とポップアップにデータを渡します。各画面は互いに依存しません。
- `core` は機能の実行、ページへの挿入、設定の保存、権限、メニュー、キー割り当てを扱います。登録済みの機能はアプリから引数で渡します。
- `ui` は入力部品、レイアウト、アイコンと機能パネル用の設定操作を提供します。
- `generated` の features と panels はビルド時に生成します。バックグラウンドは features だけを使います。

同じディレクトリでは相対パス、別のモジュールでは `@core/`、`@ui/`、`@app/`、`@generated/` を使います。個別機能の間で共通の処理が必要になったら、該当する基盤のモジュールに移します。

## 以前の作業ツリーを使う場合

旧ビルドの生成物 `src/registry.ts` と `src/settingsRegistry.ts` が残っている場合は退避してください。追加済みの個別機能では [設定](settings.md) と [ページ操作](content.md) の例に合わせて import を更新し、`bun run check` と `bun run build` を実行します。

## コードの検査

`bun run check` で型、Biome、テストをまとめて確認できます。生成物を除く `src` と `scripts` が対象です。

- 1ファイル200行、1関数50行（空行を除く）、認知的複雑度15、ブロックのネスト3段、関数内の文は20個、関数のネストは外側の関数から2段までにします。
- 型は利用する関数と同じファイルに置けます。公開する値は1つまでとし、分割代入や `export *` は明示的な名前付き export に書き換えます。
- 隣り合う関数の間、分岐やループの前後、同じブロックで先行する文がある `return` の前には空行を入れます。
- 自分で付ける識別子は英単語3語までです。`readUrlPath` は3語です。変数には `x` と `y` 以外の1文字名や `data`、`state` などを避け、用途を表す名前を付けます。
- 条件分岐やループには波括弧を付けます。三項演算子の入れ子、`let`、`var`、`class`、明示的な `any`、`as const` 以外の型アサーションを避けます。
- 変数宣言は連続5文までとし、処理の区切りに空行を入れます。
- 引数は2個までとし、3個以上の情報はオブジェクトにまとめます。複数の引数に直接 true や false を渡す場合も名前を付けます。引数への再代入は禁止です。
- boolean の型注釈や真偽値リテラルで宣言した変数・引数は is、has、can、should、will、did、was、needs で始めます。実行結果から推論される型は判定対象外です。
- コンポーネントだけで使う単純な Props は引数に直接書きます。機能と共通 UI の各モジュールは直下のファイルを公開窓口にします。同じユーティリティ型の入れ子を避けます。異なる役割を組み合わせた `Awaited<ReturnType<typeof load>>` は使用できます。
- 数値の意味は定数名で表します。検出範囲は Biome の noMagicNumbers に従います。
- タイマーの待ち時間に変数やプロパティを渡す場合は末尾を `Ms` または `_MS` にします。
- `browser.storage` と `chrome.storage` の各領域で get、set、remove に直接渡すキーは定数や生成関数で共有します。配列やオブジェクト内のキーも対象です。
- app と features の button、input、select、svg は共通 UI を使います。JSX と document.createElement、document.createElementNS の直接指定を検査します。スイッチは SwitchRow を使います。
- 名前付きの値は定義元から読み込みます。画面の入口を共有する `export { default } from "./Settings"` や型の再公開は利用できます。

標準ルールは [biome.json](../biome.json)、独自ルールは [scripts/biome](../scripts/biome) で管理します。依存検査は文字列で指定した参照が対象です。ページに挿入する UI のため、core から共通の reset.css と tokens.css を読み込めます。
