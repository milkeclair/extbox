import { sendToTab } from "@extension/content/sendToTab";
import { Button } from "@ui/components/actions/Button";
import { useEffect, useState } from "react";
import type { Preset } from "../app/presets/capture";
import { key } from "../app/presets/manual/key";
import { listPresets } from "../app/presets/manual/list";
import { layoutKeys } from "../storageKeys";
import styles from "./List.module.css";

function usePresets(origin: string) {
	const [list, setList] = useState<Preset[]>();
	const [error, setError] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		const id = key(origin);

		async function refresh(changes?: Record<string, unknown>) {
			if (changes && !(id in changes)) {
				return;
			}

			try {
				const presets = await listPresets(origin);

				if (!controller.signal.aborted) {
					setList(presets);
					setError(false);
				}
			} catch {
				setError(true);
			}
		}

		void refresh();
		browser.storage.onChanged.addListener(refresh);

		return () => {
			controller.abort();
			browser.storage.onChanged.removeListener(refresh);
		};
	}, [origin]);

	return { list, error };
}

export function PresetList({ tabId, url }: { tabId: number; url: string }) {
	const { list, error } = usePresets(new URL(url).origin);
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);

	async function apply(item?: Preset) {
		setBusy(true);
		setMessage("");
		const preset = item
			? { name: item.name, local: Boolean(item.local) }
			: null;
		try {
			await sendToTab(tabId, { id: layoutKeys.id, url, preset });
			setMessage(
				item ? `「${item.name}」を適用しました` : "元の配置に戻しました",
			);
		} catch (reason) {
			setMessage(
				reason instanceof Error
					? reason.message
					: "ページを再読み込みしてください",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className={styles.group}>
			<div className={styles.heading}>
				<strong>プリセット</strong>
				<Button disabled={busy} onClick={() => void apply()}>
					元に戻す
				</Button>
			</div>
			{error && <p role="alert">配置を読み込めません</p>}
			{list?.length === 0 && <p>このサイトの保存済み配置はありません</p>}
			{list && list.length > 0 && (
				<ul className={styles.list}>
					{list.map((item) => (
						<li key={`${Boolean(item.local)}:${item.name}`}>
							<Button disabled={busy} onClick={() => void apply(item)}>
								{item.name}
								{item.local && "（端末内）"}
								<small>{item.pattern}</small>
							</Button>
						</li>
					))}
				</ul>
			)}
			{message && <p role="status">{message}</p>}
		</div>
	);
}
