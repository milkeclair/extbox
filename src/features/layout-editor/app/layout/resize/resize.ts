import type { Box } from "@web/geometry/snapshot";
import { type Tile, tileLeaves } from "../flow/arrange";
import { divide } from "../flow/divide";
import { minimum } from "../flow/minimum";

interface Resize {
	index: number;
	area: Box;
	edge: string;
	delta: { dx: number; dy: number };
}

interface Shift {
	before: number;
	after: number;
	distance: number;
}

function clampShift({ before, after, distance }: Shift) {
	if (before < minimum || after < minimum) {
		return 0;
	}

	return Math.max(minimum - before, Math.min(after - minimum, distance));
}

// 同じ方向の境界が複数ある場合は、選択した要素に最も近い境界だけを動かす。
function adjust(tree: Tile, options: Resize): Tile {
	if (typeof tree === "number") {
		return tree;
	}

	const { index, area, edge, delta } = options;
	const { axis, parts } = tree;
	const regions = divide(tree, area);
	const current = regions.findIndex(({ tile }) =>
		tileLeaves(tile).includes(index),
	);

	const region = regions[current];
	const inner = adjust(region.tile, { ...options, area: region.area });

	if (inner !== region.tile) {
		return {
			...tree,
			parts: parts.map((part) =>
				part === parts[current] ? { ...part, tile: inner } : part,
			),
		};
	}

	const horizontal = axis === "width";
	const before = edge === (horizontal ? "w" : "n");

	const boundary = before ? current - 1 : current;

	if (
		(!before && edge !== (horizontal ? "e" : "s")) ||
		boundary < 0 ||
		boundary + 1 >= regions.length
	) {
		return tree;
	}

	const lengths = regions.map((entry) => entry.area[axis]);
	const shift = clampShift({
		before: lengths[boundary],
		after: lengths[boundary + 1],
		distance: horizontal ? delta.dx : delta.dy,
	});

	lengths[boundary] += shift;
	lengths[boundary + 1] -= shift;

	return {
		...tree,
		parts: parts.map((part, key) => ({ ...part, weight: lengths[key] })),
	};
}

export function resize(tree: Tile, options: Resize) {
	const edges = [...options.edge].sort(
		(first, second) =>
			Number("ns".includes(first)) - Number("ns".includes(second)),
	);

	return edges.reduce<Tile>(
		(result, edge) => adjust(result, { ...options, edge }),
		tree,
	);
}
