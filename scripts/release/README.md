# リリース

GitHub Actions の Repository secrets に Mozilla の API キーを `AMO_JWT_ISSUER`、
同じペアのシークレットを `AMO_JWT_SECRET` として登録します。
GitHub Releases への公開にはジョブの `github.token`（`contents: write`）を使います。

`package.json` のバージョンを更新し、`main` から Release を手動実行します。
ビルド後、Mozilla に unlisted 署名を申請し、審査用ソースを提出します。
署名済み XPI のファイル一覧と内容をビルド結果と照合します。
公開する XPI、ソース ZIP、updates.json、SHA256SUMS の4点は、下書きのハッシュと照合します。

## 署名の途中で停止した場合

署名コマンドの失敗はすべて申請状況の確認が必要です。
下書きに添付がある場合は再申請も自動公開も停止します。手動添付の XPI だけでは
署名の有効性と審査用ソースの提出完了を確認できないためです。

1. AMO で対象 ID とバージョンの申請状況を確認します。不明な間はマーカーを残します。
2. 未申請と確認できた場合に限り、残った `signing-pending.txt` を取り除いて再試行します。
3. 登録済みの場合は再申請を避け、AMO で審査用ソースの提出状況も確認します。
   提出が失敗していた場合は同じバージョンに対応するソースを AMO で補完します。
   この復旧経路では自動公開を再開できません。

## 公開後の確認

Immutable Releases の設定は公開の条件に含めません。
公開後は下書き状態が解除されたことを確認し、公開物が immutable の場合は
`gh release verify` でリリース証明も検証します。状態が不明なら証明を検証できなかった旨を警告します。

テストには Bash、jq、zip、unzip、sha256sum を使います。
`bun run check` で外部への送信なしに確認できます。
