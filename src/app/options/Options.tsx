import styles from "@app/options/Options.module.css";
import type { SettingsProps } from "@app/useSettings";
import { activeFeatures } from "@extension/feature/active";
import type { Feature } from "@extension/feature/define";
import { saveTheme } from "@extension/theme/save";
import { features } from "@generated/features";
import { SearchInput } from "@ui/components/forms/SearchInput";
import { ThemeToggle } from "@ui/components/theme/Toggle";
import { useState } from "react";
import { BackupSettings } from "./backup/Settings";
import { FeatureCard } from "./features/Card";
import { GeneralSettings } from "./general/Settings";

function matchesQuery(feature: Pick<Feature, "id" | "info">, query: string) {
	const {
		id,
		info: { name, category, description, keywords = [] },
	} = feature;

	return [name, category, description, id, ...keywords]
		.join(" ")
		.toLowerCase()
		.includes(query);
}

export function Options({ snapshot, run }: SettingsProps) {
	const [query, setQuery] = useState("");
	const search = query.trim().toLowerCase();
	const visible = features.filter((feature) => matchesQuery(feature, search));

	return (
		<>
			<div className={styles.heading}>
				<h2>機能</h2>
				<p>
					{activeFeatures(features, snapshot).length} / {features.length} 有効
				</p>
				<ThemeToggle
					value={snapshot.theme}
					onChange={(theme) => run(saveTheme(theme))}
				/>
			</div>

			{features.length > 0 && (
				<SearchInput
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			)}

			{!visible.length && (
				<p>
					{features.length
						? "一致する機能はありません。"
						: "登録された機能はありません。"}
				</p>
			)}
			{visible.map((feature) => (
				<FeatureCard
					key={feature.id}
					feature={feature}
					settings={snapshot.settings}
					disabledHere={snapshot.disabled.includes(feature.id)}
					granted={snapshot.grants[feature.id]}
					run={run}
				/>
			))}

			<GeneralSettings hasMenus={snapshot.settings.menus === true} run={run} />
			<BackupSettings run={run} />
		</>
	);
}
