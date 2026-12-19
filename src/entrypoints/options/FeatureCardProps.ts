import type { Feature } from "../../core/feature/defineFeature";
import type { Preferences } from "../../core/storage/sync";
import type { RunTask } from "../../ui/hooks/useSettings";

export interface FeatureCardProps {
	feature: Feature;
	settings: Preferences;
	granted: boolean;
	disabledHere: boolean;
	run: RunTask;
}
