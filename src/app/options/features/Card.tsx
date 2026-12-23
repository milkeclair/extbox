import type { RunTask } from "@app/settings/useSettings";
import type { Feature } from "@extension/feature/define";
import { disableFeature } from "@extension/feature/disable";
import { enableFeature } from "@extension/feature/enable";
import type { Preferences } from "@extension/settings/feature/values";
import { features } from "@generated/features";
import { Card } from "@ui/layouts/card/Card";
import { SwitchRow } from "@ui/layouts/row/SwitchRow";
import styles from "./Card.module.css";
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
			<div className={styles.heading}>
				<SwitchRow
					label={feature.info.name}
					detail={feature.info.description}
					checked={enabled}
					onChange={handleToggle}
				/>
			</div>
			{enabled && (
				<div className={styles.settings}>
					<FeatureSettings {...props} />
				</div>
			)}
		</Card>
	);
}
