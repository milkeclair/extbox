import { useEffect, useState } from "react";
import { allowed } from "../../core/permissions";
import { disabledHere } from "../../core/storage/local";
import { currentTheme, synced } from "../../core/storage/sync";
import { features } from "../../registry";

async function snapshot() {
	const [settings, disabled, theme, grants, tabs] = await Promise.all([
		synced(),
		disabledHere(),
		currentTheme(),
		Promise.all(features.map(async (f) => [f.id, await allowed(f)])),
		location.pathname === "/popup.html"
			? browser.tabs.query({ active: true, currentWindow: true })
			: [],
	]);
	return {
		settings,
		disabled,
		theme,
		url: tabs[0]?.url,
		grants: Object.fromEntries(grants),
	};
}
export function useSettings() {
	const [data, setData] = useState<Awaited<ReturnType<typeof snapshot>>>();
	const [message, setMessage] = useState("");
	useEffect(() => {
		let revision = 0;
		function refresh() {
			const token = ++revision;
			snapshot()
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
	}, []);
	useEffect(() => {
		if (data) document.documentElement.dataset.theme = data.theme;
	}, [data]);
	function run(task: Promise<unknown>, success = "") {
		setMessage("");
		task.then(() => setMessage(success)).catch((e) => setMessage(String(e)));
	}
	return { data, message, run };
}
