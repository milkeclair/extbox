import styles from "@app/options/Options.module.css";
import type { RunTask } from "@app/settings/useSettings";
import { backup } from "@extension/backup/export";
import { restore } from "@extension/backup/restore";
import { features } from "@generated/features";
import { importers } from "@generated/importers";
import { Button } from "@ui/components/actions/Button";
import { FileButton } from "@ui/components/actions/FileButton";
import { useState } from "react";

export function BackupSettings({ run }: { run: RunTask }) {
	const [result, setResult] = useState("");

	async function load(file: File) {
		setResult("");
		setResult(await restore({ features, importers }, file));
	}

	return (
		<>
			<h2>同期とバックアップ</h2>
			<p>
				デスクトップ版 Firefox
				でアドオンの同期を有効にすると、設定と名前付き配置が端末間で共有されます。
			</p>
			<p>
				バックアップにはサイトのURLも含まれます。サイトへのアクセス許可は端末ごとに必要です。
			</p>
			<div className={styles.tools}>
				<Button onClick={() => run(backup(features))}>エクスポート</Button>
				<FileButton
					label="インポート"
					accept=".json"
					onSelect={(file) => run(load(file))}
				/>
			</div>
			{result && <p role="status">{result}</p>}
		</>
	);
}
