import { tileLeaves } from "../../geometry/flow/arrange";
import type { Layout } from "../canvas";

export function flowMembers(layout: Layout) {
	const nodes = [...layout.keys()];
	const tiles = [...layout.values()].flatMap(({ flow }) =>
		flow === undefined ? [] : tileLeaves(flow),
	);

	return tiles.map((index) => nodes[index]);
}
