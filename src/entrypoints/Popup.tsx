import { useEffect, useState } from "react";
import type { Feature } from "../core/feature/defineFeature";
import { executeAction } from "../core/feature/executeAction";
import { matchesSite } from "../core/feature/matches";
import { features } from "../registry";
import { popups } from "../settingsRegistry";
import { Button } from "../ui/components/Button";
import { activeFeatures } from "../ui/settings/activeFeatures";
import { CommandSettings } from "../ui/settings/CommandSettings";
import { FeatureContext } from "../ui/settings/FeatureContext";
import type { SettingsProps } from "./options/Options";

async function getActiveTabUrl() {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
	return tab?.url;
}

async function invoke(feature: Feature) {
	// 表示時の URL を使い回すと、ページ内遷移の前の URL をコピーしてしまう。
	const url = await getActiveTabUrl();
	await executeAction(feature, url);
}

export function Popup({ data, run }: SettingsProps) {
	const [url, setUrl] = useState<string>();

	useEffect(() => {
		const controller = new AbortController();

		getActiveTabUrl()
			.then((value) => {
				if (!controller.signal.aborted) setUrl(value);
			})
			.catch(console.error);

		return () => controller.abort();
	}, []);

	const visible = activeFeatures(data).filter(
		({ id, action, matches, commands }) =>
			(popups[id] ||
				(action && action.popup !== false) ||
				(commands && Object.keys(commands).length > 0)) &&
			matchesSite(matches, url),
	);

	return (
		<>
			<h2>アクション</h2>
			{visible.map((feature) => {
				const Panel = popups[feature.id];

				return (
					<FeatureContext
						key={feature.id}
						value={{ feature, settings: data.settings, run }}
					>
						{feature.action && feature.action.popup !== false && (
							<Button onClick={() => run(invoke(feature), "実行しました")}>
								{feature.action.title}
							</Button>
						)}
						{Panel && <Panel />}
						<CommandSettings
							feature={feature}
							settings={data.settings}
							run={run}
						/>
					</FeatureContext>
				);
			})}
			{!visible.length && (
				<p>
					{features.length
						? "設定から使いたい機能を有効にしてください。"
						: "登録された機能はありません。"}
				</p>
			)}
		</>
	);
}
