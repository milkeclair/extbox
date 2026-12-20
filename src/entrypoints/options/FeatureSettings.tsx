import { requestPermissions } from "../../core/permissions/requestPermissions";
import { setLocallyDisabled } from "../../core/storage/setLocallyDisabled";
import { panels } from "../../settingsRegistry";
import { Button } from "../../ui/components/Button";
import { SettingRow } from "../../ui/components/SettingRow";
import { Switch } from "../../ui/components/Switch";
import { CommandSettings } from "../../ui/settings/CommandSettings";
import { FeatureContext } from "../../ui/settings/FeatureContext";
import type { FeatureCardProps } from "./FeatureCard";

export function FeatureSettings({
	feature,
	settings,
	granted,
	disabledHere,
	run,
}: FeatureCardProps) {
	const { id, name, permissions = [], matches = [] } = feature;
	const Panel = panels[id];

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

			{Panel && (
				<FeatureContext value={{ feature, settings, run }}>
					<Panel />
				</FeatureContext>
			)}

			<CommandSettings feature={feature} settings={settings} run={run} />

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
