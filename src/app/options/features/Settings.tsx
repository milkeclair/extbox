import { CommandSettings } from "@app/shortcut/Settings";
import { requestPermissions } from "@extension/permission/request";
import { requiredPermissions } from "@extension/permission/required";
import { setLocallyDisabled } from "@extension/settings/device/setDisabled";
import { features } from "@generated/features";
import { panels } from "@generated/panels";
import { Button } from "@ui/components/actions/Button";
import { SettingRow } from "@ui/layouts/row/SettingRow";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import type { FeatureCardProps } from "./Card";

export function FeatureSettings({
	feature,
	settings,
	granted,
	disabledHere,
	run,
}: FeatureCardProps) {
	const {
		id,
		info: { name },
	} = feature;
	const Panel = panels[id];
	const { permissions, origins } = requiredPermissions(feature);

	return (
		<>
			{!granted && (
				<SettingRow
					label="権限が必要です"
					detail={[...permissions, ...origins].join(", ")}
				>
					<Button onClick={() => run(requestPermissions(feature))}>許可</Button>
				</SettingRow>
			)}

			{Panel && (
				<Panel
					disabledHere={disabledHere}
					feature={feature}
					settings={settings}
					run={run}
				/>
			)}

			<SwitchRow
				label="この端末でのみ停止"
				ariaLabel={`${name}をこの端末でのみ停止`}
				checked={disabledHere}
				onChange={(value) =>
					run(setLocallyDisabled({ features, id, isDisabled: value }))
				}
			/>
			<CommandSettings feature={feature} settings={settings} run={run} />
		</>
	);
}
