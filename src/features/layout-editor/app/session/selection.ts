import type { Layout } from "../layout/render/canvas";
import { saveLayout } from "../presets/automatic/save";
import { choosePresets } from "../presets/choose";
import { presetId } from "../presets/manual/identity";
import type { Preset } from "../presets/snapshot/capture";
import { compose } from "../presets/snapshot/compose";
import { difference } from "../presets/snapshot/difference";
import { restorePreset } from "../presets/snapshot/restore";
import { updatePreset } from "./update";

export interface Source {
	original: Layout;
	presets: Preset[];
	target: Preset;
	base: Layout;
}

export function presetSelection() {
	const sources = new WeakMap<Layout, Source>();

	function remember(
		layout: Layout,
		{
			presets,
			target = presets.at(-1),
		}: { presets: Preset[]; target?: Preset },
	) {
		if (!target) {
			sources.delete(layout);

			return;
		}

		sources.set(layout, createSource({ layout, presets, target }));
	}

	function inherit(previous: Layout, next: Layout) {
		const source = sources.get(previous);

		if (source && !sources.has(next)) {
			sources.set(next, source);
		}
	}

	async function save(layout: Layout, valid: () => boolean) {
		const source = sources.get(layout);

		if (!source) {
			return saveLayout(layout, valid);
		}

		const next = await persist({ source, layout, valid });

		if (next && valid()) {
			remember(layout, next);
		}
	}

	return {
		remember,
		inherit,
		save,
		source: (layout: Layout) => sources.get(layout),
		current(layout: Layout) {
			const source = sources.get(layout);

			return source && compose(source.presets, source.target);
		},
	};
}

function createSource({
	layout,
	presets,
	target,
}: {
	layout: Layout;
	presets: Preset[];
	target: Preset;
}): Source {
	const lower = compose(presets.slice(0, presets.indexOf(target)));
	const base = lower && restorePreset(lower);

	return {
		original: layout,
		presets,
		target,
		base: base ?? new Map(),
	};
}

async function persist({
	source,
	layout,
	valid,
}: {
	source: Source;
	layout: Layout;
	valid: () => boolean;
}) {
	const { target: preset, presets, base, original } = source;

	const delta = difference(layout, base);

	if (!presetId(preset)) {
		const page = await saveLayout(delta, valid);
		const remaining = presets.filter((item) => item !== preset);

		return { presets: page ? [...remaining, page] : remaining };
	}

	const updated =
		original === layout
			? preset
			: await updatePreset({ preset, layout: delta, valid });
	const stack = await choosePresets(presets, updated);

	if (valid()) {
		await saveLayout(updated, valid);

		return { presets: stack, target: updated };
	}
}
