import type { Layout } from "../canvas";
import { tileLeaves } from "./flow/arrange";

export function flowMembers<T>(layout: Layout<T>) {
	const nodes = [...layout.keys()];
	const tiles = [...layout.values()].flatMap(({ flow }) =>
		flow === undefined ? [] : tileLeaves(flow),
	);

	return tiles.map((index) => nodes[index]);
}
