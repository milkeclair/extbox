import type { Layout } from "../layout/canvas";
import { type Tile, tileLeaves } from "../layout/compute/flow/arrange";

export function savedEntries<T>(
	layout: Layout<T>,
	identify: (node: T) => string | undefined,
) {
	const nodes = [...layout.keys()];
	const selectors = nodes.map(identify);

	// 連動する分割は一部だけ復元すると別の要素に配置が移る。
	for (const [index, patch] of [...layout.values()].entries()) {
		if (patch.flow === undefined) {
			continue;
		}

		const members = [index, ...tileLeaves(patch.flow)];

		if (members.some((member) => !selectors[member])) {
			for (const member of members) {
				selectors[member] = undefined;
			}
		}
	}

	const indices = selectors.flatMap((selector, index) =>
		selector ? [index] : [],
	);

	return indices.flatMap((index) => {
		const selector = selectors[index];
		const patch = layout.get(nodes[index]);

		if (!selector || !patch) {
			return [];
		}

		const { box, widths, flow, ...rest } = patch;
		const rules = widths?.map(({ selector, width }) => ({ selector, width }));

		return [
			{
				selector,
				patch: {
					...rest,
					...box,
					...(rules && { widths: rules }),
					...(flow !== undefined && { flow: remap(flow, indices) }),
				},
			},
		];
	});
}

function remap(tile: Tile, indices: number[]): Tile {
	if (typeof tile === "number") {
		return indices.indexOf(tile);
	}

	return {
		...tile,
		parts: tile.parts.map((part) => ({
			...part,
			tile: remap(part.tile, indices),
		})),
	};
}
