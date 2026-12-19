import { useEffect, useState } from "react";
import { hasPermissions } from "../../core/permissions";
import { getLocallyDisabledIds } from "../../core/storage/local";
import { currentTheme, readSyncedSettings } from "../../core/storage/sync";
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

export function useSettings() {
	const [data, setData] = useState<SettingsSnapshot>();
	const [message, setMessage] = useState("");

	useEffect(() => {
		let revision = 0;

		// 連続した変更通知のうち、最後に開始した読み込みだけを反映する。
		async function refresh() {
			const token = ++revision;
			try {
				const result = await loadSettings();
				if (token === revision) setData(result);
			} catch (error) {
				if (token === revision) setMessage(String(error));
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
			revision++;
			for (const event of events) event.removeListener(refresh);
		};
	}, []);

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
