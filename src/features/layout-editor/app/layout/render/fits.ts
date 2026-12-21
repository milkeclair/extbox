import type { Box } from "@web/geometry/snapshot";

// 横幅だけを変えると、本文の折り返しで自動計算される高さも変わる。
export function fits(
	actual: Box,
	{ target, size }: { target: Box; size?: Partial<Box> },
) {
	return (
		actual.width > 0 &&
		actual.height > 0 &&
		Math.abs(actual.x - target.x) <= 1 &&
		Math.abs(actual.y - target.y) <= 1 &&
		(size?.width === undefined || Math.abs(actual.width - target.width) <= 1) &&
		(size?.height === undefined || Math.abs(actual.height - target.height) <= 1)
	);
}
