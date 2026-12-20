# リリース

GitHub Actions の Repository secrets に Mozilla の API キーを `AMO_JWT_ISSUER`、
同じペアのシークレットを `AMO_JWT_SECRET` として登録します。
GitHub Releases への公開にはジョブの `github.token`（`contents: write`）を使います。

`package.json` のバージョンを更新し、`main` から Release を手動実行します。
