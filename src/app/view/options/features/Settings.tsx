import { requestPermissions } from "@core/permission/request";
import { setLocallyDisabled } from "@core/settings/device/setDisabled";
import { features } from "@generated/features";
import { panels } from "@generated/panels";
import { Button } from "@ui/actions/Button";
import { FeatureContext } from "@ui/feature/Context";
import { Switch } from "@ui/forms/Switch";
import { SettingRow } from "@ui/layout/SettingRow";
import { CommandSettings } from "@ui/shortcut/Settings";
import type { FeatureCardProps } from "./Card";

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
					onChange={(value) =>
						run(setLocallyDisabled({ features, id, isDisabled: value }))
					}
				/>
			</SettingRow>
		</>
	);
}
