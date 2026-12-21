import type { Strip, Tile } from "../../../geometry/flow/arrange";
import type { Move } from "./move";

const gap = 8;

// 下に続くブロックがあれば、その先頭に挿入して基準のブロックの高さを保つ。
function below(tree: Tile, target: number): number | undefined {
	if (typeof tree === "number") {
		return;
	}

	if (tree.axis === "height") {
		const index = tree.parts.findIndex((part) => part.tile === target);
		const next = tree.parts[index + 1]?.tile;

		if (index >= 0 && typeof next === "number") {
			return next;
		}
	}

	for (const part of tree.parts) {
		const found = below(part.tile, target);

		if (found !== undefined) {
			return found;
		}
	}
}

export function insert(
	tree: Tile,
	{ source, target, position, heights }: Move,
) {
	const following = position === "bottom" ? below(tree, target) : undefined;
	const anchor = following ?? target;
	const [size, rest] = weights({ source, following, heights });
	const moving = { tile: source, weight: size };
	const other = { tile: anchor, weight: rest };

	return {
		target: anchor,
		strip: {
			axis: position === "left" || position === "right" ? "width" : "height",
			gap,
			parts:
				following !== undefined || position === "left" || position === "top"
					? [moving, other]
					: [other, moving],
		} satisfies Strip,
	};
}

interface Space {
	source: number;
	following?: number;
	heights?: Move["heights"];
}

// 長い一覧の直前に挿入しても、移動したブロックが一覧の半分まで伸びないようにする。
function weights({ source, following, heights }: Space) {
	if (following === undefined || !heights) {
		return [1, 1];
	}

	const available = heights(following) - gap;

	if (available <= 0) {
		return [1, 1];
	}

	const size = Math.min(heights(source), available / 2);

	return [size, available - size];
}
