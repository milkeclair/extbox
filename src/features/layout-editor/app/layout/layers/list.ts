import { tileLeaves } from "../flow/arrange";
import type { Layout, Patch } from "../render/canvas";
import type { WidthRule } from "../similarity/apply";

export interface Layer<T> {
	kind: keyof Patch;
	nodes: T[];
	rule?: WidthRule;
}

const individual = ["box", "hidden", "scroll", "locked"] as const;

export function listLayers<T>(layout: Layout<T>) {
	const nodes = [...layout.keys()];
	const layers: Layer<T>[] = [];
	const groups = new Map<string, T[]>();

	for (const [node, patch] of layout) {
		for (const kind of individual) {
			if (patch[kind] !== undefined) {
				layers.push({ kind, nodes: [node] });
			}
		}

		for (const rule of patch.widths ?? []) {
			layers.push({ kind: "widths", nodes: [node], rule });
		}

		if (patch.flow !== undefined) {
			layers.push({
				kind: "flow",
				nodes: tileLeaves(patch.flow).map((index) => nodes[index]),
			});
		}

		if (patch.group) {
			const members = groups.get(patch.group) ?? [];
			members.push(node);
			groups.set(patch.group, members);
		}
	}

	for (const members of groups.values()) {
		layers.push({ kind: "group", nodes: members });
	}

	return layers;
}
