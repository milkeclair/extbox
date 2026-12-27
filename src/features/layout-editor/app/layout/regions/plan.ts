import { boxBounds } from "@web/geometry/bounds";
import type { Tile } from "../flow/arrange";
import { minimum } from "../flow/minimum";
import { rectangles } from "../flow/rectangles";
import type { region } from "./region";

export type Region = NonNullable<ReturnType<typeof region>>;

export function plan(ctx: Region, tile: Tile) {
	const {
		nodes,
		layout,
		tree: { box },
		items,
	} = ctx;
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
		const { locked, hidden, group, scroll, collection } =
			layout.get(node) ?? {};

		if (locked) {
			return;
		}

		result.set(node, {
			group,
			collection,
			hidden,
			scroll,
			flow: node === owner ? tile : undefined,
		});
	}

	return { target, result };
}
