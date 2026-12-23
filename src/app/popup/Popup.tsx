import type { SettingsProps } from "@app/settings/useSettings";
import { CommandSettings } from "@app/shortcut/Settings";
import { activeTab } from "@extension/content/active";
import { activeFeatures } from "@extension/feature/active";
import type { Feature } from "@extension/feature/define";
import { executeAction } from "@extension/feature/execute";
import { matchesSite } from "@extension/feature/matches";
import { features } from "@generated/features";
import { popups } from "@generated/panels";
import { Button } from "@ui/components/actions/Button";
import { SearchInput } from "@ui/components/forms/SearchInput";
import { useEffect, useState } from "react";
import styles from "./Popup.module.css";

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

const searchThreshold = 4;

function useAvailable(snapshot: SettingsProps["snapshot"]) {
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

	return activeFeatures(snapshot.ordered, snapshot).filter(
		({ id, action, access, commands }) =>
			(popups[id] ||
				(action && action.popup !== false) ||
				(browser.commands && commands && Object.keys(commands).length > 0)) &&
			matchesSite(access?.matches, url),
	);
}

export function Popup({ snapshot, run }: SettingsProps) {
	const [query, setQuery] = useState("");
	const available = useAvailable(snapshot);
	const search =
		available.length >= searchThreshold ? query.trim().toLowerCase() : "";
	const visible = available.filter(({ info, action }) =>
		[info.name, action?.title, ...(info.keywords ?? [])]
			.join(" ")
			.toLowerCase()
			.includes(search),
	);

	return (
		<>
			<div className={styles.heading}>
				<h2>機能</h2>
				<Button onClick={() => run(browser.runtime.openOptionsPage())}>
					設定
				</Button>
			</div>
			{available.length >= searchThreshold && (
				<SearchInput
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			)}

			{visible.map((feature) => {
				const Panel = popups[feature.id];

				const content = (
					<>
						{feature.action && feature.action.popup !== false && (
							<Button onClick={() => run(invoke(feature))}>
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
					</>
				);

				return visible.length === 1 ? (
					<section className={styles.panel} key={feature.id}>
						{content}
					</section>
				) : (
					<details name="features" className={styles.panel} key={feature.id}>
						<summary>{feature.info.name}</summary>
						{content}
					</details>
				);
			})}
			{!visible.length && (
				<p>
					{available.length
						? "一致する機能はありません"
						: "このページで使える機能はありません"}
				</p>
			)}
		</>
	);
}
