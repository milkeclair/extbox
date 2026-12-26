import type { Layout } from "../layout/render/canvas";
import { choosePresets } from "../presets/choose";
import { capturePreset, type Preset } from "../presets/snapshot/capture";
import { compose } from "../presets/snapshot/compose";
import { difference } from "../presets/snapshot/difference";
import { restorePreset } from "../presets/snapshot/restore";

export async function draftPreset({
	name,
	pattern,
	all,
	current,
}: {
	name: string;
	pattern: string;
	all: Preset[];
	current: Layout;
}) {
	const draft = { name: name.trim(), pattern, entries: [], id: "draft" };
	const sources = await choosePresets(all, draft);
	const base = compose(sources.slice(0, sources.indexOf(draft)));
	const inherited = base && restorePreset(base);
	const delta = inherited ? difference(current, inherited) : current;

	if (inherited && !delta.size && name.trim()) {
		return draft;
	}

	return capturePreset({ name, pattern, layout: delta });
}
