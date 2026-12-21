import type { Box } from "../../arrangement/geometry/snapshot";

interface Pair {
	current: Box;
	other: Box;
	axis: "row" | "column";
	limit: number;
}

// 画面内で共有する辺が長い候補を優先し、列内の小さなカード同士の並びと区別する。
export function sharedSpan({ current, other, axis, limit }: Pair) {
	const horizontal = axis === "column";
	const start = horizontal ? "x" : "y";
	const size = horizontal ? "width" : "height";
	const cross = horizontal ? "y" : "x";
	const span = horizontal ? "height" : "width";

	const end = Math.min(
		current[start] + current[size],
		other[start] + other[size],
	);

	if (end > Math.max(current[start], other[start]) + 1) {
		return 0;
	}

	const bottom = Math.min(
		limit,
		current[cross] + current[span],
		other[cross] + other[span],
	);
	const top = Math.max(0, current[cross], other[cross]);

	return Math.max(0, bottom - top);
}
