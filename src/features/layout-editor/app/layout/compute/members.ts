import type { Layout } from "../canvas";
import { tileLeaves } from "./flow/arrange";

export function flowMembers(layout: Layout) {
	const nodes = [...layout.keys()];
	const tiles = [...layout.values()].flatMap(({ flow }) =>
		flow === undefined ? [] : tileLeaves(flow),
	);

	return tiles.map((index) => nodes[index]);
}
