import styles from "@app/options/Options.module.css";
import type { SettingsProps } from "@app/settings/useSettings";
import { activeFeatures } from "@extension/feature/active";
import type { Feature } from "@extension/feature/define";
import { saveTheme } from "@extension/theme/save";
import { Button } from "@ui/components/actions/Button";
import { SearchInput } from "@ui/components/forms/SearchInput";
import { ThemeToggle } from "@ui/components/theme/Toggle";
import { useState } from "react";
import { BackupSettings } from "./backup/Settings";
import { FeatureCard } from "./features/Card";
import { GeneralSettings } from "./general/Settings";
import { OrderEditor } from "./order/Editor";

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
	const [editing, setEditing] = useState(false);
	const [query, setQuery] = useState("");

	if (editing) {
		return (
			<OrderEditor
				initial={snapshot.ordered}
				close={() => setEditing(false)}
				run={run}
			/>
		);
	}

	return (
		<>
			<div className={styles.heading}>
				<h2>機能</h2>
				<p>
					{activeFeatures(snapshot.ordered, snapshot).length} /{" "}
					{snapshot.ordered.length} 有効
				</p>
				{snapshot.ordered.length > 1 && (
					<Button onClick={() => setEditing(true)}>並べ替え</Button>
				)}
				<ThemeToggle
					value={snapshot.theme}
					onChange={(theme) => run(saveTheme(theme))}
				/>
			</div>
			{snapshot.ordered.length > 0 && (
				<SearchInput
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
			)}
			<FeatureList snapshot={snapshot} run={run} query={query} />
			<GeneralSettings hasMenus={snapshot.settings.menus === true} run={run} />
			<BackupSettings run={run} />
		</>
	);
}

function FeatureList({
	snapshot,
	run,
	query,
}: SettingsProps & { query: string }) {
	const features = snapshot.ordered;
	const search = query.trim().toLowerCase();
	const visible = features.filter((feature) => matchesQuery(feature, search));

	return (
		<>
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
		</>
	);
}
