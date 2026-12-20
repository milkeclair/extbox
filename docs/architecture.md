# モジュールの配置

個別機能の入口は `src/features/<id>/` の `feature.ts`、`content.tsx`（または `content.ts`）、`Settings.tsx`、`Popup.tsx` です。必要なものだけ用意し、大きくなった処理は同じ機能の配下に分けます。バックグラウンドの処理は機能定義から参照します。

- `app/background` で起動、設定反映、機能のライフサイクル、スクリプト登録を管理します。
- `app/view` の App と useSettings が設定画面とポップアップにデータを渡します。各画面は互いに依存しません。
- `core` は機能の実行、ページへの挿入、設定の保存、権限、メニュー、キー割り当てを扱います。登録済みの機能はアプリから引数で渡します。
- `ui` は入力部品、レイアウト、アイコンと機能パネル用のフックを提供します。
- `generated` の features と panels はビルド時に生成します。バックグラウンドは features だけを使います。

同じディレクトリでは相対パス、別のモジュールでは `@core/`、`@ui/`、`@app/`、`@generated/` を使います。個別機能の間で共通の処理が必要になったら、該当する基盤のモジュールに移します。

## 以前の作業ツリーを使う場合

旧ビルドの生成物 `src/registry.ts` と `src/settingsRegistry.ts` が残っている場合は退避してください。追加済みの個別機能では [設定](settings.md) と [ページ操作](content.md) の例に合わせて import を更新し、`bun run check` と `bun run build` を実行します。

## コードの検査

`bun run check` で型、Biome、テストをまとめて確認できます。生成物を除く `src` と `scripts` が対象です。

- 1ファイル200行、1関数50行（空行を除く）、認知的複雑度15、ブロックのネスト3段、引数4個までにします。
- 型は利用する関数と同じファイルに置けます。公開する値は1つまでとし、分割代入や `export *` は明示的な名前付き export に書き換えます。
- 隣り合う関数の間と、同じブロックで先行する文がある `return` の前には空行を入れます。
- 自分で付ける識別子は英単語3語までです。`readUrlPath` は3語です。変数には `x` と `y` 以外の1文字名や `data`、`state` などを避け、用途を表す名前を付けます。
- 条件分岐やループには波括弧を付けます。三項演算子の入れ子、`let`、`var`、`class`、明示的な `any`、`as const` 以外の型アサーションを避けます。

標準ルールは [biome.json](../biome.json)、独自の構文と命名は [syntax.ts](../scripts/biome/syntax.ts)、依存方向は [imports.ts](../scripts/biome/imports.ts) で管理します。依存検査は文字列で指定した参照が対象です。ページに挿入する UI のため、core から共通の reset.css と tokens.css を読み込めます。
