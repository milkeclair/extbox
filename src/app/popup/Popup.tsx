import { CommandSettings } from "@app/shortcut/Settings";
import type { SettingsProps } from "@app/useSettings";
import { activeTab } from "@extension/content/active";
import { activeFeatures } from "@extension/feature/active";
import type { Feature } from "@extension/feature/define";
import { executeAction } from "@extension/feature/execute";
import { matchesSite } from "@extension/feature/matches";
import { features } from "@generated/features";
import { popups } from "@generated/panels";
import { Button } from "@ui/components/actions/Button";
import { Fragment, useEffect, useState } from "react";

async function activeTabUrl() {
	const tab = await activeTab();

	return tab?.url;
}

async function invoke(
	feature: Pick<Feature, "id" | "action" | "access" | "settings">,
) {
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
		({ id, action, access, commands }) =>
			(popups[id] ||
				(action && action.popup !== false) ||
				(commands && Object.keys(commands).length > 0)) &&
			matchesSite(access?.matches, url),
	);

	return (
		<>
			<h2>アクション</h2>
			{visible.map((feature) => {
				const Panel = popups[feature.id];

				return (
					<Fragment key={feature.id}>
						{feature.action && feature.action.popup !== false && (
							<Button onClick={() => run(invoke(feature), "実行しました")}>
								{feature.action.title}
							</Button>
						)}
						{Panel && (
							<Panel feature={feature} settings={snapshot.settings} run={run} />
						)}
						<CommandSettings
							feature={feature}
							settings={snapshot.settings}
							run={run}
						/>
					</Fragment>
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
