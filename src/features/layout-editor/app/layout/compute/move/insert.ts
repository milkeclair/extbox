import type { Strip, Tile } from "../flow/arrange";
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
	{ source, target, position, measure }: Move,
) {
	const axis = position === "left" || position === "right" ? "width" : "height";
	const next = position === "bottom" ? below(tree, target) : undefined;
	const requested = measure?.(source)[axis];

	// 下段に収まらない場合は、狙った枠の中を分割して後続を保つ。
	const following =
		next !== undefined &&
		measure &&
		requested &&
		measure(next).height - gap >= requested * 2
			? next
			: undefined;
	const anchor = following ?? target;
	const available = (measure?.(anchor)[axis] ?? 0) - gap;
	const size =
		requested && available > 0 ? Math.min(requested, available / 2) : 1;

	const moving = { tile: source, weight: size };
	const other = { tile: anchor, weight: available > 0 ? available - size : 1 };
	const before =
		following !== undefined || position === "left" || position === "top";

	return {
		target: anchor,
		strip: {
			axis,
			gap,
			parts: before ? [moving, other] : [other, moving],
		} satisfies Strip,
	};
}
