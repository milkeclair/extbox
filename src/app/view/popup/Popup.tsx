import type { SettingsProps } from "@app/view/useSettings";
import { activeFeatures } from "@core/feature/active";
import type { Feature } from "@core/feature/define";
import { executeAction } from "@core/feature/execute";
import { matchesSite } from "@core/feature/matches";
import { features } from "@generated/features";
import { popups } from "@generated/panels";
import { Button } from "@ui/actions/Button";
import { FeatureContext } from "@ui/feature/Context";
import { CommandSettings } from "@ui/shortcut/Settings";
import { useEffect, useState } from "react";

async function activeTabUrl() {
	const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

	return tab?.url;
}

async function invoke(feature: Feature) {
	// 表示時の URL を使い回すと、ページ内遷移の前の URL をコピーしてしまう。
	const url = await activeTabUrl();
	await executeAction({ features, feature, url });
}

export function Popup({ snapshot, run }: SettingsProps) {
	const [url, setUrl] = useState<string>();

	useEffect(() => {
		const controller = new AbortController();

		activeTabUrl()
			.then((value) => {
				if (!controller.signal.aborted) {
					setUrl(value);
				}
			})
			.catch(console.error);

		return () => controller.abort();
	}, []);

	const visible = activeFeatures(features, snapshot).filter(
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
						value={{ feature, settings: snapshot.settings, run }}
					>
						{feature.action && feature.action.popup !== false && (
							<Button onClick={() => run(invoke(feature), "実行しました")}>
								{feature.action.title}
							</Button>
						)}
						{Panel && <Panel />}
						<CommandSettings
							feature={feature}
							settings={snapshot.settings}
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
