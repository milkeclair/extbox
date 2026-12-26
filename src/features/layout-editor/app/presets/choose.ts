import { matchesScope } from "@web/navigation/path";
import { type Selection, scopeKey } from "./automatic/scopes";
import { matchingPresets } from "./manual/applicable";
import { presetId } from "./manual/identity";
import type { Preset } from "./snapshot/capture";

export async function choosePresets(list: Preset[], chosen: Preset) {
	const key = scopeKey();
	const selection = presetId(chosen);

	if (!selection || !matchesScope(chosen.pattern, location.pathname)) {
		return [chosen];
	}

	const history: Selection[] =
		(await browser.storage.local.get(key))[key] ?? [];
	const choices = history.filter((item) => item.pattern !== chosen.pattern);
	const latest = {
		pattern: chosen.pattern,
		selection,
		revision: (history[0]?.revision ?? 0) + 1,
	};

	return matchingPresets([chosen, ...list], [latest, ...choices]);
}
