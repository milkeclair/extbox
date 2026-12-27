import type { Preset } from "../presets/snapshot/capture";
import { mergeEntries } from "../presets/snapshot/merge";
import type { Source } from "../session/selection";

export function keepTargets(
	preset: Pick<Preset, "pattern" | "entries">,
	{
		previous,
		source,
	}: { previous: Preset; source?: Pick<Source, "target" | "pending"> },
) {
	const entries =
		source?.pending &&
		JSON.stringify(source.target) === JSON.stringify(previous)
			? source.pending
			: previous.entries;

	if (
		preset.pattern.includes("*") ||
		entries.some((entry) => entry.alternatives)
	) {
		preset.entries = mergeEntries(entries, preset.entries);
	}
}
