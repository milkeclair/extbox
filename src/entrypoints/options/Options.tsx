import { useState } from "react";
import type { Feature } from "../../core/feature/defineFeature";
import { saveTheme } from "../../core/storage/sync";
import { features } from "../../registry";
import { Card, SearchInput, Select, SettingRow } from "../../ui/components";
import { activeFeatures, type SettingsProps } from "../../ui/hooks/useSettings";
import styles from "../app.module.css";
import { BackupSettings } from "./BackupSettings";
import { FeatureCard } from "./FeatureCard";
import { SyncedSwitch } from "./SyncedSwitch";

function matchesQuery(feature: Feature, query: string) {
	const { name, category, description, id, keywords = [] } = feature;

	return [name, category, description, id, ...keywords]
		.join(" ")
		.toLowerCase()
		.includes(query);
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
			</div>

			<SearchInput
				value={query}
				onChange={(event) => setQuery(event.target.value)}
			/>

			{!visible.length && <p>一致する機能はありません。</p>}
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

function GeneralSettings({ data, run }: SettingsProps) {
	return (
		<>
			<h2>共通設定</h2>
			<Card>
				<SettingRow label="テーマ">
					<Select
						aria-label="テーマ"
						value={data.theme}
						onChange={(event) => run(saveTheme(event.target.value))}
					>
						<option value="system">システム</option>
						<option value="light">ライト</option>
						<option value="dark">ダーク</option>
					</Select>
				</SettingRow>

				<SyncedSwitch
					name="menus"
					label="右クリックメニューに表示"
					checked={data.settings.menus}
					run={run}
				/>
			</Card>
		</>
	);
}
