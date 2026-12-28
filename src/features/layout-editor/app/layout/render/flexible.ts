import type { Tile } from "../flow/arrange";
import type { Layout, Patch } from "./canvas";

function proportions(flow: Tile, patches: Patch[]): Tile {
	if (typeof flow === "number") {
		return flow;
	}

	const sizes = flow.parts.map(({ tile }) =>
		typeof tile === "number" ? patches[tile]?.box?.[flow.axis] : undefined,
	);
	const complete = sizes.every((size) => size !== undefined && size > 0);

	return {
		...flow,
		parts: flow.parts.map((part, index) => ({
			...part,
			tile: proportions(part.tile, patches),
			weight: complete ? (sizes[index] ?? part.weight) : part.weight,
		})),
	};
}

// 外辺をリサイズした後は分割時の比率と表示寸法が異なる。全員の寸法があればそちらを使う。
export function flexible<T>(layout: Layout<T>): Layout<T> {
	const patches = [...layout.values()];

	return new Map(
		[...layout].map(([node, { box, flow, ...other }]) => {
			const patch: Patch = { ...other };

			if (box?.free) {
				patch.box = box;
			}

			if (flow !== undefined) {
				patch.flow = proportions(flow, patches);
			}

			return [node, patch];
		}),
	);
}
