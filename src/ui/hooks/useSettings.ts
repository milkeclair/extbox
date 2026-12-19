import { useEffect, useRef, useState } from "react";
import { hasPermissions } from "../../core/permissions/hasPermissions";
import { currentTheme } from "../../core/storage/currentTheme";
import { getLocallyDisabledIds } from "../../core/storage/getLocallyDisabledIds";
import { readSyncedSettings } from "../../core/storage/readSyncedSettings";
import { features } from "../../registry";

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
		readSyncedSettings(),
		getLocallyDisabledIds(),
		currentTheme(),
		loadPermissions(),
	]);

	return { settings, disabled, theme, grants };
}

type SettingsSnapshot = Awaited<ReturnType<typeof loadSettings>>;
export type RunTask = (task: Promise<unknown>, success?: string) => void;

export interface SettingsProps {
	data: SettingsSnapshot;
	run: RunTask;
}

export function activeFeatures({
	settings,
	grants,
	disabled,
}: SettingsSnapshot) {
	return features.filter(
		({ id }) => settings[id] && grants[id] && !disabled.includes(id),
	);
}

function useSettingsSnapshot(onError: (message: string) => void) {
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

export function useSettings() {
	const [message, setMessage] = useState("");
	const data = useSettingsSnapshot(setMessage);
	const theme = data?.theme;

	useEffect(() => {
		if (theme) document.documentElement.dataset.theme = theme;
	}, [theme]);

	function run(task: Promise<unknown>, success = "") {
		setMessage("");
		task
			.then(() => setMessage(success))
			.catch((error) => setMessage(String(error)));
	}

	return { data, message, run };
}
