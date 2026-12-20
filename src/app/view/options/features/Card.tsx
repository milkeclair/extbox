import type { RunTask } from "@app/view/useSettings";
import type { Feature } from "@core/feature/define";
import { disableFeature } from "@core/feature/disable";
import { enableFeature } from "@core/feature/enable";
import type { Preferences } from "@core/settings/feature/values";
import { features } from "@generated/features";
import { Switch } from "@ui/forms/Switch";
import { Card } from "@ui/layout/Card";
import { SettingRow } from "@ui/layout/SettingRow";
import { FeatureSettings } from "./Settings";

export interface FeatureCardProps {
	feature: Feature;
	settings: Preferences;
	granted: boolean;
	disabledHere: boolean;
	run: RunTask;
}

export function FeatureCard(props: FeatureCardProps) {
	const { feature, settings, granted, run } = props;
	const enabled = settings[feature.id] === true;

	function handleToggle(isChecked: boolean) {
		run(
			isChecked
				? enableFeature(feature, granted)
				: disableFeature({ features, feature, settings }),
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
