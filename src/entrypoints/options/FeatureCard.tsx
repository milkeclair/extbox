import type { Feature } from "../../core/feature/defineFeature";
import { disableFeature } from "../../core/feature/disableFeature";
import { enableFeature } from "../../core/feature/enableFeature";
import type { Preferences } from "../../core/storage/featureValues";
import { Card } from "../../ui/components/Card";
import { SettingRow } from "../../ui/components/SettingRow";
import { Switch } from "../../ui/components/Switch";
import type { RunTask } from "../../ui/hooks/useSettings";
import { FeatureSettings } from "./FeatureSettings";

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
