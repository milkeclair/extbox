import { matchesScope } from "@web/navigation/path";
import type { Selection } from "../automatic/scopes";
import type { Preset } from "../snapshot/capture";
import { presetId } from "./identity";

function rank(pattern: string) {
	const parts = pattern.split("*");

	return {
		exact: parts.length === 1,
		fixed: parts.join("").length,
		wildcards: parts.length - 1,
	};
}

function priority(left: string, right: string) {
	const first = rank(left);
	const second = rank(right);

	return (
		Number(first.exact) - Number(second.exact) ||
		first.fixed - second.fixed ||
		second.wildcards - first.wildcards
	);
}

export function matchingPresets(presets: Preset[], history: Selection[] = []) {
	const choices = new Map<string, Preset>();
	const remembered = new Map(history.map((item) => [item.pattern, item]));

	for (const preset of presets) {
		const { pattern } = preset;
		const choice = remembered.get(pattern);

		if (choices.has(pattern) || !matchesScope(pattern, location.pathname)) {
			continue;
		}

		if (!choice || choice.selection === presetId(preset)) {
			choices.set(pattern, preset);
		}
	}

	const revision = (pattern: string) => remembered.get(pattern)?.revision ?? 0;

	return [...choices.values()].sort(
		(first, second) =>
			priority(first.pattern, second.pattern) ||
			revision(first.pattern) - revision(second.pattern),
	);
}
