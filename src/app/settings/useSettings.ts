import { orderedFeatures } from "@app/features/ordered";
import { hasPermissions } from "@extension/permission/has";
import { disabledIds } from "@extension/settings/device/disabled";
import { readSyncedSettings } from "@extension/settings/sync/read";
import { currentTheme } from "@extension/theme/current";
import { features } from "@generated/features";
import { useEffect, useRef, useState } from "react";

async function loadPermissions() {
	const entries = await Promise.all(
		features.map(
			async (feature): Promise<[string, boolean]> => [
				feature.id,
				await hasPermissions(feature),
			],
		),
	);

	return Object.fromEntries(entries);
}

async function loadSettings() {
	const [settings, disabled, theme, grants] = await Promise.all([
		readSyncedSettings(features),
		disabledIds(features),
		currentTheme(),
		loadPermissions(),
	]);

	return {
		settings,
		disabled,
		theme,
		grants,
		ordered: orderedFeatures(features, settings),
	};
}

type SettingsSnapshot = Awaited<ReturnType<typeof loadSettings>>;

function useSettingsSnapshot(onError: (message: string) => void) {
	const [snapshot, setSnapshot] = useState<SettingsSnapshot>();
	const latestRequest = useRef<Promise<SettingsSnapshot> | null>(null);

	useEffect(() => {
		// 権限と設定の通知が重なると、古い読み込みが後から完了して表示を巻き戻すことがある。
		async function refresh() {
			const request = loadSettings();
			latestRequest.current = request;

			try {
				const result = await request;

				if (latestRequest.current === request) {
					setSnapshot(result);
				}
			} catch (error) {
				if (latestRequest.current === request) {
					onError(String(error));
				}
			}
		}

		const events = [
			browser.storage.sync.onChanged,
			browser.storage.local.onChanged,
			browser.permissions.onAdded,
			browser.permissions.onRemoved,
		];

		for (const event of events) {
			event.addListener(refresh);
		}

		void refresh();

		return () => {
			latestRequest.current = null;

			for (const event of events) {
				event.removeListener(refresh);
			}
		};
	}, [onError]);

	return snapshot;
}

export function useSettings() {
	const [message, setMessage] = useState("");
	const snapshot = useSettingsSnapshot(setMessage);
	const theme = snapshot?.theme;

	useEffect(() => {
		if (theme) {
			document.documentElement.dataset.theme = theme;
		}
	}, [theme]);

	function run(task: Promise<unknown>, success = "") {
		setMessage("");
		task
			.then(() => setMessage(success))
			.catch((error) => setMessage(String(error)));
	}

	return { snapshot, message, run };
}

export type RunTask = ReturnType<typeof useSettings>["run"];

export interface SettingsProps {
	snapshot: SettingsSnapshot;
	run: RunTask;
}
