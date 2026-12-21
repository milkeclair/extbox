import { matchesScope } from "./scope";
import type { Preset } from "./store";

export function matchingPresets(presets: Preset[]) {
	return presets.filter((preset) =>
		matchesScope(preset.pattern, location.pathname),
	);
}
