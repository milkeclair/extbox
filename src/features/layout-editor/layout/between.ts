import type { Box } from "./geometry";

function horizontal([first, last]: [Box, Box], middle: Box) {
	return (
		first.x + first.width <= middle.x + 1 &&
		middle.x + middle.width <= last.x + 1 &&
		middle.y < Math.min(first.y + first.height, last.y + last.height) &&
		middle.y + middle.height > Math.max(first.y, last.y)
	);
}

function vertical([first, last]: [Box, Box], middle: Box) {
	return (
		first.y + first.height <= middle.y + 1 &&
		middle.y + middle.height <= last.y + 1 &&
		middle.x < Math.min(first.x + first.width, last.x + last.width) &&
		middle.x + middle.width > Math.max(first.x, last.x)
	);
}

interface Swap {
	source: Box;
	target: Box;
}

// 幅や高さの違う両端を交換するとき、間のブロックも差分だけずらして隙間を保つ。
export function between({ source, target }: Swap, middle: Box) {
	const [left, right] =
		source.x < target.x ? [source, target] : [target, source];
	const [top, bottom] =
		source.y < target.y ? [source, target] : [target, source];

	if (left.width !== right.width && horizontal([left, right], middle)) {
		return { ...middle, x: middle.x + right.width - left.width };
	}

	if (top.height !== bottom.height && vertical([top, bottom], middle)) {
		return { ...middle, y: middle.y + bottom.height - top.height };
	}
}
