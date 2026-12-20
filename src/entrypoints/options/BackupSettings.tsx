import { type ChangeEvent, useRef } from "react";
import { backup } from "../../core/storage/backup";
import { restore } from "../../core/storage/restore";
import { Button } from "../../ui/components/Button";
import type { RunTask } from "../../ui/hooks/useSettings";
import styles from "../app.module.css";

export function BackupSettings({ run }: { run: RunTask }) {
	const fileInput = useRef<HTMLInputElement>(null);

	function handleImport(event: ChangeEvent<HTMLInputElement>) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (file) run(restore(file));

		// 同じファイルを再選択しても change が発火するように選択を解除する。
		input.value = "";
	}

	return (
		<>
			<h2>同期とバックアップ</h2>
			<p>
				Firefox Sync
				で拡張機能の同期を有効にすると、設定が端末間で共有されます。
			</p>
			<div className={styles.tools}>
				<Button onClick={() => run(backup())}>エクスポート</Button>
				<Button onClick={() => fileInput.current?.click()}>インポート</Button>
				<input
					ref={fileInput}
					hidden
					type="file"
					accept=".json"
					onChange={handleImport}
				/>
			</div>
		</>
	);
}
