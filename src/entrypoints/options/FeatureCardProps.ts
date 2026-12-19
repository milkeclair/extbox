import type { Feature } from "../../core/feature/Feature";
import type { Preferences } from "../../core/storage/Preferences";
import type { RunTask } from "../../ui/settings/RunTask";

export interface FeatureCardProps {
	feature: Feature;
	settings: Preferences;
	granted: boolean;
	disabledHere: boolean;
	run: RunTask;
}
