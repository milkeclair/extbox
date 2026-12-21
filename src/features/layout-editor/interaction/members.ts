import type { Layout } from "../layout/canvas";
import { tileLeaves } from "../layout/flow/arrange";

export function flowMembers(layout: Layout) {
	const nodes = [...layout.keys()];
	const tiles = [...layout.values()].flatMap(({ flow }) =>
		flow === undefined ? [] : tileLeaves(flow),
	);

	return tiles.map((index) => nodes[index]);
}
