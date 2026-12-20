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
