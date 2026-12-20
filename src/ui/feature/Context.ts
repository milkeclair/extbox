import type { Feature } from "@core/feature/define";
import type { Preferences } from "@core/settings/feature/values";

import { createContext } from "react";

interface PanelContext {
	feature: Feature;
	settings: Preferences;
	run: (task: Promise<unknown>) => void;
}

export const FeatureContext = createContext<PanelContext | null>(null);
