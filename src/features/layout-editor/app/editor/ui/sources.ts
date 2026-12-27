import type { Layer } from "../../layout/layers/list";
import type { Layout } from "../../layout/render/canvas";
import { difference } from "../../presets/snapshot/difference";
import { restorePreset } from "../../presets/snapshot/restore";
import type { Layers } from "./layers";

function includes(layout: Layout, entry: Layer<HTMLElement>) {
	return entry.nodes.some((node) => {
		const patch = layout.get(node);

		if (entry.kind === "grid" || entry.kind === "widths") {
			return entry.kind === "grid"
				? !!patch?.collection?.grid
				: patch?.collection?.widths?.some(
						(item) => item.selector === entry.rule?.selector,
					);
		}

		return patch?.[entry.kind] !== undefined;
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
		const rows =
			entry.kind === "box"
				? boxRows(entry.nodes[0], {
						current,
						layers: [{ name: source?.target.name, layout: own }, ...parents],
					})
				: [];
		const reveal =
			inherited &&
			entry.kind === "hidden" &&
			current.get(entry.nodes[0])?.hidden;

		return { label: origin, rows, inherited, reveal };
	};
}

export interface Measurement {
	label: string;
	value: number;
	owner?: string;
}

function boxRows(
	node: HTMLElement,
	{
		current,
		layers,
	}: { current: Layout; layers: { name?: string; layout: Layout }[] },
) {
	const box = current.get(node)?.box;
	const rows: Measurement[] = [];

	for (const [key, label] of [
		["width", "幅"],
		["height", "高さ"],
		["x", "横位置"],
		["y", "縦位置"],
	] as const) {
		const value = box?.[key];

		if (value === undefined) {
			continue;
		}

		const owner = layers.find(
			(item) => item.layout.get(node)?.box?.[key] !== undefined,
		)?.name;
		rows.push({ label, value, owner });
	}

	return rows;
}
