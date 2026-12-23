import { sendToTab } from "@extension/content/sendToTab";
import { Button } from "@ui/components/actions/Button";
import { useEffect, useState } from "react";
import { key } from "../app/presets/manual/key";
import { listPresets } from "../app/presets/manual/list";
import { removePreset } from "../app/presets/manual/remove";
import type { Preset } from "../app/presets/snapshot/capture";
import { layoutKeys } from "../storage/storageKeys";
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

function useActions(tabId: number | undefined, url: string) {
	const [message, setMessage] = useState("");
	const [busy, setBusy] = useState(false);

	async function remove(item: Preset) {
		const source = item.local ? "この端末" : "保存済みの配置";

		if (!confirm(`${source}から「${item.name}」を削除しますか？`)) {
			return;
		}

		setBusy(true);
		setMessage("");
		try {
			await removePreset(new URL(url).origin, item);
		} catch {
			setMessage("配置を削除できませんでした");
		} finally {
			setBusy(false);
		}
	}

	async function apply(item?: Preset) {
		if (tabId === undefined) {
			return;
		}

		setBusy(true);
		setMessage("");
		const preset = item
			? { name: item.name, local: Boolean(item.local) }
			: null;
		try {
			await sendToTab(tabId, { id: layoutKeys.id, url, preset });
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

	return { message, busy, apply, remove };
}

export function PresetList({
	tabId,
	url,
	canDelete = false,
	heading = "プリセット",
}: {
	tabId: number | undefined;
	url: string;
	canDelete?: boolean;
	heading?: string;
}) {
	const { list, error } = usePresets(new URL(url).origin);
	const { message, busy, apply, remove } = useActions(tabId, url);

	return (
		<div className={styles.group}>
			<div className={styles.heading}>
				<strong>{heading}</strong>
				{tabId !== undefined && (
					<Button disabled={busy} onClick={() => void apply()}>
						元に戻す
					</Button>
				)}
			</div>
			{error && <p role="alert">配置を読み込めません</p>}
			{list?.length === 0 && <p>このサイトの保存済み配置はありません</p>}
			{list && list.length > 0 && (
				<ul className={styles.list}>
					{list.map((item) => (
						<li key={`${Boolean(item.local)}:${item.name}`}>
							<Button
								disabled={busy || tabId === undefined}
								onClick={() => void apply(item)}
							>
								{item.name}
								{item.local && "（端末内）"}
								<small>{item.pattern}</small>
							</Button>
							{canDelete && (
								<Button
									disabled={busy}
									aria-label={`${item.name}${item.local ? "（端末内）" : ""}を削除`}
									onClick={() => void remove(item)}
								>
									削除
								</Button>
							)}
						</li>
					))}
				</ul>
			)}
			{message && <p role="alert">{message}</p>}
		</div>
	);
}
