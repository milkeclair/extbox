import { useEffect, useRef, useState } from "react";
import { loadSettings } from "../settings/loadSettings";
import type { SettingsSnapshot } from "../settings/SettingsSnapshot";

export function useSettingsSnapshot(onError: (message: string) => void) {
	const [data, setData] = useState<SettingsSnapshot>();
	const latestRequest = useRef<Promise<SettingsSnapshot> | null>(null);

	useEffect(() => {
		// 権限と設定の通知が重なると、古い読み込みが後から完了して表示を巻き戻すことがある。
		async function refresh() {
			const request = loadSettings();
			latestRequest.current = request;

			try {
				const result = await request;
				if (latestRequest.current === request) setData(result);
			} catch (error) {
				if (latestRequest.current === request) onError(String(error));
			}
		}

		const events = [
			browser.storage.onChanged,
			browser.permissions.onAdded,
			browser.permissions.onRemoved,
		];

		for (const event of events) event.addListener(refresh);
		void refresh();

		return () => {
			latestRequest.current = null;
			for (const event of events) event.removeListener(refresh);
		};
	}, [onError]);

	return data;
}
