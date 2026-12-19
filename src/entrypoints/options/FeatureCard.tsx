import { disableFeature } from "../../core/feature/disableFeature";
import { enableFeature } from "../../core/feature/enableFeature";
import { Card } from "../../ui/components/Card";
import { SettingRow } from "../../ui/components/SettingRow";
import { Switch } from "../../ui/components/Switch";
import type { FeatureCardProps } from "./FeatureCardProps";
import { FeatureSettings } from "./FeatureSettings";

export function FeatureCard(props: FeatureCardProps) {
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
