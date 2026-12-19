# Extbox

Firefox 用の小さな機能をまとめて管理する拡張機能です。React と CSS Modules で画面を作り、Bun で Firefox 向け Manifest V3 パッケージを生成します。

## 試す

Bun 1.5 と zip を使用します。

```sh
bun install --frozen-lockfile
bun run build
```

Firefox の `about:debugging#/runtime/this-firefox` で「一時的なアドオンを読み込む」を選び、`dist/manifest.json` を開きます。一時インストールの有効期間はブラウザーの終了までです。

ツールバーの Extbox → 設定から「URL クリーナー」を有効にし、クリップボードへの書き込みを許可します。Web ページでポップアップまたは右クリックメニューから「整形した URL をコピー」を選ぶと、utm_*・gclid・fbclid を除いた URL がコピーされます。リンクを右クリックした場合はリンク先が対象です。

- 機能の有効状態、個別設定、テーマ、メニュー表示は Firefox の storage.sync に保存します。端末間で共有するには Firefox Sync でアドオンの同期を有効にします。
- 「この端末でのみ停止」は storage.local に保存します。JSON のエクスポートと復元は同期設定のみが対象です。任意権限は各端末で許可します。
- 署名用の ID は `extbox@milkeclair.com` です。通常配布には Mozilla の署名が必要です。

## 機能の追加

```sh
bun run create-feature my-tool
bun run create-feature site-tools --content --matches 'https://example.com/*' --settings
bun run create-feature link-tool --popup --menu --command --background
```

引数が機能 ID だけの場合は端末で対話式に選べます。ID は英小文字で始め、英小文字・数字・ハイフンを使います。既存のフォルダーは上書きしません。

1. `src/features/<id>/feature.ts` に表示名、説明、検索キーワード、任意権限を記述します。定義はビルドでも読み込むため、ブラウザー API は関数内で呼び出してください。
2. `action.run` に URL と設定を使う処理を書きます。ポップアップ、メニュー、ショートカットが共有します。キーは Firefox の拡張機能のショートカット管理で割り当てます。
3. `settings` にキーとラベルを追加するとスイッチが生成されます。独自の表示には同じディレクトリの Settings.tsx と CSS Modules を使います。共通部品は src/ui/components、色と余白は src/ui/styles で管理します。アイコンは public/icon.png のみです。
4. サイト別の UI は content.ts から呼ぶ `src/core/feature/mount.ts` の `mount` 内で Shadow DOM に追加します。有効化後に対象ページを再読み込みしてください。イベントなどの後始末は mount のコールバックから関数で返します。
5. `bun run check` と `bun run build` を実行し、Firefox で拡張機能を再読み込みします。

レジストリはビルドとチェック時に生成します。監視ビルドは `bun run dev`、署名前の ZIP は `bun run package` で作成します。

## コードの書き方

- 関数やコンポーネントなど、実行時の値の export は原則 1 ファイル 1 つにします。
- 特定の関数の内部でしか使わない補助関数は同じファイルに置き、export しません。
- 型は主に使う関数やコンポーネントと同じファイルに定義します。例えば `FeatureCardProps` は `FeatureCard.tsx` に置き、他のファイルでも必要な場合だけ型として export します。
- TypeScript と TSX は空行・コメントを含めて 1 ファイル 200 行以内に収めます。
- 変数の宣言には `const` を使い、関数とオブジェクトで処理を組み立てます。外部から受け取った型が不明な値は `unknown` から絞り込みます。
- 関数内でも、入力検証、変換、保存など処理の目的が切り替わる箇所で空行を入れます。
- 一見簡単な別案に落とし穴があるときは、なぜ採用しなかったかを該当箇所に日本語で残します。

`bun run check` では Biome の標準ルールと `scripts/syntax.grit` で行数、`let`、`var`、明示的な `any`、クラス宣言・式を検査します。
