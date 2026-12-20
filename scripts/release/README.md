# リリース

GitHub Actions の Repository secrets に Mozilla の API キーを `AMO_JWT_ISSUER`、
同じペアのシークレットを `AMO_JWT_SECRET` として登録します。
GitHub Releases への公開にはジョブの `github.token`（`contents: write`）を使います。

`package.json` のバージョンを更新し、`main` から Release を手動実行します。

## 実行順

[Release ワークフロー](../../.github/workflows/release.yml) は CI とビルドの成功後、次の順に処理します。

1. `draft/prepare.sh` がバージョンと対象コミットを確認し、下書きを用意します。
2. `source/archive.sh` が下書きに添付物がないことを確認し、対象コミットから審査用 ZIP を作成します。
3. `signing/sign.sh` が下書きに申請中の印を付け、Mozilla にソースを提出して unlisted 署名を依頼します。成功時だけ同じジョブの一時ディレクトリを次に渡します。
4. `signing/verify-and-upload.sh` が XPI の一覧と内容をビルド結果と照合し、XPI と ZIP を下書きに添付して申請中の印を外します。
5. `distribution/generate.sh` が更新情報とチェックサムを生成します。
6. `publish/publish.sh` が残りの2点を添付し、4点のハッシュを照合して公開します。公開後に状態を確認し、immutable の場合は証明も検証します。

申請中の印や添付物が残った場合は、Mozilla 側の申請・ソース提出状況と下書きを手動で確認してください。公開ステップで失敗した場合は、公開済みかどうかも確認してください。
