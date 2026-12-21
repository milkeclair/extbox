import { boxBounds } from "../../geometry/bounds";
import type { Tile } from "../../geometry/flow/arrange";
import { minimum } from "../../geometry/flow/minimum";
import { rectangles } from "../../geometry/flow/rectangles";
import type { region } from "./region";

export type Region = NonNullable<ReturnType<typeof region>>;

export function plan(ctx: Region, tile: Tile) {
	const { nodes, layout, box, items } = ctx;
	const positions = new Map(rectangles(tile, box));
	const boxes = items.flatMap(
		(item) => positions.get(nodes.indexOf(item)) ?? [],
	);
	const target = boxBounds(boxes);

	if (
		boxes.length !== items.length ||
		[...positions.values()].some(
			(area) => area.width < minimum || area.height < minimum,
		)
	) {
		return;
	}

	const result = new Map(layout);
	const owner = nodes[Math.min(...positions.keys())];

	for (const index of positions.keys()) {
		const node = nodes[index];
		const { locked, hidden, group, scroll } = layout.get(node) ?? {};

		if (locked) {
			return;
		}

		result.set(node, {
			group,
			hidden,
			scroll: scroll ?? true,
			flow: node === owner ? tile : undefined,
		});
	}

	return { target, result };
}
