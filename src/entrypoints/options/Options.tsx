import { useState } from "react";
import type { Feature } from "../../core/feature/defineFeature";
import { saveTheme } from "../../core/storage/saveTheme";
import { features } from "../../registry";
import { SearchInput } from "../../ui/components/SearchInput";
import { ThemeToggle } from "../../ui/components/ThemeToggle";
import type { RunTask, SettingsSnapshot } from "../../ui/hooks/useSettings";
import { activeFeatures } from "../../ui/settings/activeFeatures";
import styles from "../app.module.css";
import { BackupSettings } from "./BackupSettings";
import { FeatureCard } from "./FeatureCard";
import { GeneralSettings } from "./GeneralSettings";

function matchesQuery(feature: Feature, query: string) {
	const { name, category, description, id, keywords = [] } = feature;

	return [name, category, description, id, ...keywords]
		.join(" ")
		.toLowerCase()
		.includes(query);
}

export interface SettingsProps {
	data: SettingsSnapshot;
	run: RunTask;
}

export function Options({ data, run }: SettingsProps) {
	const [query, setQuery] = useState("");
	const search = query.trim().toLowerCase();
	const visible = features.filter((feature) => matchesQuery(feature, search));

	return (
		<>
			<div className={styles.heading}>
				<h2>機能</h2>
				<p>
					{activeFeatures(data).length} / {features.length} 有効
				</p>
				<ThemeToggle
					value={data.theme}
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
					settings={data.settings}
					disabledHere={data.disabled.includes(feature.id)}
					granted={data.grants[feature.id]}
					run={run}
				/>
			))}

			<GeneralSettings data={data} run={run} />
			<BackupSettings run={run} />
		</>
	);
}
