import { useEffect, useState } from "react";
import type { Feature } from "../core/feature/defineFeature";
import { executeAction } from "../core/feature/lifecycle";
import { matchesSite } from "../core/feature/matches";
import { Button } from "../ui/components";
import { activeFeatures, type SettingsProps } from "../ui/hooks/useSettings";

async function getActiveTabUrl() {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
	return tab?.url;
}

async function invoke(feature: Feature) {
	await executeAction(feature, await getActiveTabUrl());
}

export function Popup({ data, run }: SettingsProps) {
	const [url, setUrl] = useState<string>();
	useEffect(() => {
		let cancelled = false;
		getActiveTabUrl()
			.then((value) => {
				if (!cancelled) setUrl(value);
			})
			.catch(console.error);
		return () => {
			cancelled = true;
		};
	}, []);

	const actions = activeFeatures(data).filter(
		({ action, matches }) =>
			action && action.popup !== false && matchesSite(matches, url),
	);

	return (
		<>
			<h2>アクション</h2>
			{actions.map((feature) => (
				<Button
					key={feature.id}
					onClick={() => run(invoke(feature), "実行しました")}
				>
					{feature.action?.title}
				</Button>
			))}
			{!actions.length && <p>設定から使いたい機能を有効にしてください。</p>}
		</>
	);
}
