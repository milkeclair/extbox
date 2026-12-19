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

async function snapshot(isPopup: boolean) {
	const [settings, disabled, theme, grants, tabs] = await Promise.all([
		readSyncedSettings(),
		getLocallyDisabledIds(),
		currentTheme(),
		loadPermissions(),
		isPopup ? browser.tabs.query({ active: true, currentWindow: true }) : [],
	]);

	const activeFeatures = features.filter(
		({ id }) => settings[id] && grants[id] && !disabled.includes(id),
	);

	return {
		activeFeatures,
		settings,
		disabled,
		theme,
		url: tabs[0]?.url,
		grants,
	};
}

export type RunTask = (task: Promise<unknown>, success?: string) => void;
type SettingsSnapshot = Awaited<ReturnType<typeof snapshot>>;

export interface SettingsProps {
	data: SettingsSnapshot;
	run: RunTask;
}

export function useSettings(isPopup: boolean) {
	const [data, setData] = useState<SettingsSnapshot>();
	const [message, setMessage] = useState("");

	useEffect(() => {
		let revision = 0;
		function refresh() {
			const token = ++revision;
			snapshot(isPopup)
				.then((result) => {
					if (token === revision) setData(result);
				})
				.catch((e) => setMessage(String(e)));
		}
		const events = [
			browser.storage.onChanged,
			browser.permissions.onAdded,
			browser.permissions.onRemoved,
		];
		for (const event of events) event.addListener(refresh);
		refresh();
		return () => {
			for (const event of events) event.removeListener(refresh);
		};
	}, [isPopup]);

	useEffect(() => {
		if (data) document.documentElement.dataset.theme = data.theme;
	}, [data]);

	function run(task: Promise<unknown>, success = "") {
		setMessage("");
		task.then(() => setMessage(success)).catch((e) => setMessage(String(e)));
	}
	return { data, message, run };
}
