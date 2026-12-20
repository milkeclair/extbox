import { createContext } from "react";
import type { Feature } from "../../core/feature/defineFeature";
import type { Preferences } from "../../core/storage/featureValues";
import type { RunTask } from "../hooks/useSettings";

interface PanelContext {
	feature: Feature;
	settings: Preferences;
	run: RunTask;
}

export const FeatureContext = createContext<PanelContext | null>(null);
