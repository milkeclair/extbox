import { Fragment } from "react";
import { requestPermissions } from "../../core/permissions/requestPermissions";
import { setLocallyDisabled } from "../../core/storage/setLocallyDisabled";
import { panels } from "../../settingsRegistry";
import { Button } from "../../ui/components/Button";
import { SettingRow } from "../../ui/components/SettingRow";
import { Switch } from "../../ui/components/Switch";
import type { FeatureCardProps } from "./FeatureCard";
import { SyncedSwitch } from "./SyncedSwitch";

export function FeatureSettings({
	feature,
	settings,
	granted,
	disabledHere,
	run,
}: FeatureCardProps) {
	const { id, name, permissions = [], matches = [] } = feature;
	const Panel = panels[id] ?? Fragment;

	const rows = Object.entries(feature.settings ?? {}).map(([key, value]) => {
		if (typeof value !== "boolean") return null;
		const settingName = `${id}.${key}`;

		return (
			<SyncedSwitch
				key={settingName}
				name={settingName}
				label={key}
				checked={settings[settingName] === true}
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
