import type { Layout, Patch } from "../../layout/render/canvas";
import type { Preset } from "./capture";
import { savedEntries } from "./entries";
import { overlay } from "./overlay";

export type ActivePreset = {
	sources: Preset[];
	target: Preset;
	pattern: string;
	entries: Preset["entries"];
};

function serialized(preset: Pick<Preset, "entries">) {
	const layout = new Map<string, Patch>();

	for (const { selector, patch } of preset.entries) {
		const { x, y, width, height, free, widths, grid, ...other } = patch;
		const options: Patch = other;

		if (widths || grid) {
			options.collection = { ...(widths && { widths }), ...(grid && { grid }) };
		}

		const box = { x, y, width, height, free };
		layout.set(
			selector,
			Object.values(box).some((value) => value !== undefined)
				? { ...options, box }
				: options,
		);
	}

	return layout;
}

export function compose(
	sources: Preset[],
	target?: Preset,
): ActivePreset | undefined {
	const top = sources.at(-1);

	if (!top) {
		return;
	}

	const layout = sources.reduce<Layout<string>>(
		(base, preset) => overlay(base, serialized(preset)),
		new Map(),
	);

	const addresses = new Map(
		sources.flatMap((source) =>
			source.entries.map((entry) => [entry.selector, entry] as const),
		),
	);

	return {
		pattern: top.pattern,
		sources,
		target: target ?? top,
		entries: savedEntries(layout, (selector) => selector).map((entry) => ({
			...addresses.get(entry.selector),
			...entry,
		})),
	};
}
