import type { Layer } from "../../layout/layers/list";
import type { Layout } from "../../layout/render/canvas";
import { difference } from "../../presets/snapshot/difference";
import { restorePreset } from "../../presets/snapshot/restore";
import type { Layers } from "./layers";

function includes(layout: Layout, entry: Layer<HTMLElement>) {
	return entry.nodes.some((node) => {
		const patch = layout.get(node);

		return entry.rule
			? patch?.widths?.some((item) => item.selector === entry.rule?.selector)
			: patch?.[entry.kind] !== undefined;
	});
}

export function layerSources({
	source,
	current,
}: Pick<Layers, "source" | "current">) {
	const own = source ? difference(current, source.base) : current;
	const parents =
		source?.presets
			.slice(0, source.presets.indexOf(source.target))
			.reverse()
			.map((item) => ({
				name: item.name,
				layout: restorePreset(item) ?? new Map(),
			})) ?? [];

	return (entry: Layer<HTMLElement>) => {
		const inherited = !includes(own, entry);
		const origin = inherited
			? parents.find((item) => includes(item.layout, entry))?.name
			: source?.target.name;
		const label =
			entry.kind === "box"
				? boxOwners(entry.nodes[0], [
						{ name: source?.target.name, layout: own },
						...parents,
					])
				: origin;
		const reveal =
			inherited &&
			entry.kind === "hidden" &&
			current.get(entry.nodes[0])?.hidden;

		return { label, inherited, reveal };
	};
}

function boxOwners(
	node: HTMLElement,
	layers: { name?: string; layout: Layout }[],
) {
	const names = new Map<string, string[]>();

	for (const [key, label] of [
		["width", "幅"],
		["height", "高さ"],
		["x", "横位置"],
		["y", "縦位置"],
	] as const) {
		const owner = layers.find(
			(item) => item.layout.get(node)?.box?.[key] !== undefined,
		)?.name;

		if (owner) {
			names.set(owner, [...(names.get(owner) ?? []), label]);
		}
	}

	if (names.size === 1) {
		return names.keys().next().value;
	}

	return [...names]
		.map(([name, keys]) => `${keys.join("と")}は${name}`)
		.join("、");
}
