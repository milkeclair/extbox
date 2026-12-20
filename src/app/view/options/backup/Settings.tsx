import styles from "@app/view/options/Options.module.css";
import type { RunTask } from "@app/view/useSettings";
import { backup } from "@core/backup/export";
import { restore } from "@core/backup/restore";
import { features } from "@generated/features";
import { Button } from "@ui/actions/Button";
import { FileButton } from "@ui/actions/FileButton";

export function BackupSettings({ run }: { run: RunTask }) {
	return (
		<>
			<h2>同期とバックアップ</h2>
			<p>
				Firefox Sync
				で拡張機能の同期を有効にすると、設定が端末間で共有されます。
			</p>
			<div className={styles.tools}>
				<Button onClick={() => run(backup(features))}>エクスポート</Button>
				<FileButton
					label="インポート"
					accept=".json"
					onSelect={(file) => run(restore(features, file))}
				/>
			</div>
		</>
	);
}
