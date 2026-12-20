const gap = 8;
const minWidth = 88;
const minHeight = 60;

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}
// DOMRect の座標はプロトタイプ上にあるので、展開の前に値を取り出す。
function snapshot({ x, y, width, height }: Box): Box {
	return { x, y, width, height };
}

function bounds(boxes: Box[]): Box {
	const x = Math.min(...boxes.map((target) => target.x));
	const y = Math.min(...boxes.map((target) => target.y));

	return {
		x,
		y,
		width: Math.max(...boxes.map((target) => target.x + target.width)) - x,
		height: Math.max(...boxes.map((target) => target.y + target.height)) - y,
	};
}

function swap(source: Box, target: Box): [Box, Box] {
	// 幅が異なる左右のパネルでも、外側の端と間隔は維持する。
	if (source.x + source.width <= target.x + 1) {
		return [
			{ ...source, x: target.x + target.width - source.width },
			{ ...target, x: source.x },
		];
	}

	if (target.x + target.width <= source.x + 1) {
		return [
			{ ...source, x: target.x },
			{ ...target, x: source.x + source.width - target.width },
		];
	}

	if (source.y + source.height <= target.y + 1) {
		return [
			{ ...source, y: target.y + target.height - source.height },
			{ ...target, y: source.y },
		];
	}

	if (target.y + target.height <= source.y + 1) {
		return [
			{ ...source, y: target.y },
			{ ...target, y: source.y + source.height - target.height },
		];
	}

	return [target, source];
}

interface DockOptions {
	width?: number;
	parent: Box;
	side: Box;
	isLeft: boolean;
	height: number;
}

function docked({
	parent,
	side,
	isLeft,
	height,
	width = side.width,
}: DockOptions) {
	const left = Math.min(parent.x, side.x);
	const right = Math.max(parent.x + parent.width, side.x + side.width);
	const columnWidth = parent.width + side.width - width;
	const column = {
		...parent,
		x: isLeft ? right - columnWidth : left,
		width: columnWidth,
	};

	const slotX = isLeft ? left : right - width;
	const top = Math.max(parent.y, side.y);
	const target = { x: slotX + gap, y: top, width: width - 2 * gap, height };
	const suggestions = { ...side, x: slotX, y: top + height + gap, width };

	return { column, target, suggestions };
}

interface AdjustmentOptions {
	edge: string;
	start: string;
	end: string;
	delta: number;
}

function adjustment({ edge, start, end, delta }: AdjustmentOptions) {
	if (edge.includes(start)) {
		return -delta;
	}

	return edge.includes(end) ? delta : 0;
}

interface ResizeOptions {
	box: Box;
	edge: string;
	delta: { dx: number; dy: number };
	keepRatio: boolean;
}

function resize({ box, edge, delta: { dx, dy }, keepRatio }: ResizeOptions) {
	const newWidth = Math.max(
		minWidth,
		box.width + adjustment({ edge, start: "w", end: "e", delta: dx }),
	);
	const newHeight = Math.max(
		minHeight,
		box.height + adjustment({ edge, start: "n", end: "s", delta: dy }),
	);
	const width =
		keepRatio && !/[we]/.test(edge)
			? (newHeight * box.width) / box.height
			: newWidth;
	const height = keepRatio ? (width * box.height) / box.width : newHeight;

	return {
		width,
		height,
		x: box.x + (edge.includes("w") ? box.width - width : 0),
		y: box.y + (edge.includes("n") ? box.height - height : 0),
	};
}

export const geometry = { docked, snapshot, bounds, swap, resize };
