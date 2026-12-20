import type { Feature } from "@core/feature/defineFeature";
import type { Preferences } from "@core/storage/featureValues";
import type { RunTask } from "@ui/hooks/useSettings";
import { createContext } from "react";

interface PanelContext {
	feature: Feature;
	settings: Preferences;
	run: RunTask;
}

export const FeatureContext = createContext<PanelContext | null>(null);
