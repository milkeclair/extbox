import type { Preset } from "../capture";
import { matchesScope } from "../scope";

export function matchingPresets(presets: Preset[]) {
	return presets.filter((preset) =>
		matchesScope(preset.pattern, location.pathname),
	);
}
