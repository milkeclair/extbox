import { matchesScope } from "@web/navigation/path";
import type { Preset } from "../snapshot/capture";

export function matchingPresets(presets: Preset[]) {
	return presets.filter((preset) =>
		matchesScope(preset.pattern, location.pathname),
	);
}
