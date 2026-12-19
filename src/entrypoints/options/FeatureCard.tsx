import { Fragment } from "react";
import type { Feature } from "../../core/feature/defineFeature";
import { disableFeature, enableFeature } from "../../core/feature/lifecycle";
import { requestPermissions } from "../../core/permissions";
import { setLocallyDisabled } from "../../core/storage/local";
import type { Preferences } from "../../core/storage/sync";
import { panels } from "../../settingsRegistry";
import { Button, Card, SettingRow, Switch } from "../../ui/components";
import type { RunTask } from "../../ui/hooks/useSettings";
import { SyncedSwitch } from "./SyncedSwitch";

interface Props {
	feature: Feature;
	settings: Preferences;
	granted: boolean;
	disabledHere: boolean;
	run: RunTask;
}

export function FeatureCard(props: Props) {
	const { feature, settings, granted, run } = props;
	const enabled = settings[feature.id];

	function handleToggle(checked: boolean) {
		run(
			checked
				? enableFeature(feature, granted)
				: disableFeature(feature, settings),
		);
	}

	return (
		<Card>
			<SettingRow label={feature.name} detail={feature.description}>
				<Switch
					label={feature.name}
					checked={enabled}
					onChange={handleToggle}
				/>
			</SettingRow>
			{enabled && <FeatureSettings {...props} />}
		</Card>
	);
}

function FeatureSettings({
	feature,
	settings,
	granted,
	disabledHere,
	run,
}: Props) {
	const { id, name, permissions = [], matches = [] } = feature;
	const Panel = panels[id] ?? Fragment;

	const rows = Object.entries(feature.settings ?? {}).map(([key, label]) => {
		const settingName = `${id}.${key}`;

		return (
			<SyncedSwitch
				key={settingName}
				name={settingName}
				label={label}
				checked={settings[settingName]}
				run={run}
			/>
		);
	});

	return (
		<>
			{!granted && (
				<SettingRow
					label="権限が必要です"
					detail={[...permissions, ...matches].join(", ")}
				>
					<Button onClick={() => run(requestPermissions(feature))}>許可</Button>
				</SettingRow>
			)}

			<Panel>{rows}</Panel>

			<SettingRow label="この端末でのみ停止">
				<Switch
					label={`${name}をこの端末でのみ停止`}
					checked={disabledHere}
					onChange={(value) => run(setLocallyDisabled(id, value))}
				/>
			</SettingRow>
		</>
	);
}
