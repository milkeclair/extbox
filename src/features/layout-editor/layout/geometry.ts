export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}
export type Drop = "left" | "right" | "top" | "bottom" | "swap";

// DOMRect の座標はプロトタイプ上にあるので、展開の前に値を取り出す。
function snapshot({ x, y, width, height }: Box): Box {
	return { x, y, width, height };
}

interface SplitOptions {
	source: Box;
	target: Box;
	edge: Exclude<Drop, "swap">;
}

function split({ source, target, edge }: SplitOptions): [Box, Box] {
	const horizontal = edge === "left" || edge === "right";
	const size = horizontal ? "width" : "height";
	const start = horizontal ? "x" : "y";
	const adjacent =
		Math.abs(source[start] + source[size] - target[start]) < 64 ||
		Math.abs(target[start] + target[size] - source[start]) < 64;
	const area = adjacent ? bounds([source, target]) : target;
	const half = Math.floor((area[size] - 8) / 2);
	const first = { ...area, [size]: half };
	const last = { ...first, [start]: area[start] + half + 8 };

	return edge === "left" || edge === "top" ? [first, last] : [last, first];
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
	parent: Box;
	side: Box;
	isLeft: boolean;
	height: number;
}

function docked({ parent, side, isLeft, height }: DockOptions) {
	const [column, slot] =
		side.x < parent.x === isLeft ? [parent, side] : swap(parent, side);
	const target = {
		x: slot.x - (column.x - parent.x) + 8,
		y: Math.max(parent.y, side.y),
		width: slot.width - 16,
		height,
	};

	return { column, target };
}

interface ZoneOptions {
	box: Box;
	x: number;
	y: number;
	viewportHeight?: number;
}

function zone({ box, x, y, viewportHeight = Infinity }: ZoneOptions): Drop {
	const horizontal = (x - box.x) / box.width;
	// 長いコメント欄でも、見えている範囲の中央へ落とせば交換できる。
	const top = Math.max(0, box.y);
	const height = Math.min(viewportHeight, box.y + box.height) - top;
	const vertical = (y - top) / height;
	const margin = Math.min(horizontal, 1 - horizontal, vertical, 1 - vertical);
	if (margin > 0.18) {
		return "swap";
	}
	if (
		(margin === horizontal || margin === 1 - horizontal) &&
		box.width >= 200
	) {
		return horizontal < 0.5 ? "left" : "right";
	}
	if (box.height >= 150) {
		return vertical < 0.5 ? "top" : "bottom";
	}

	return "swap";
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
		88,
		box.width + adjustment({ edge, start: "w", end: "e", delta: dx }),
	);
	const newHeight = Math.max(
		60,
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

export const geometry = { docked, snapshot, bounds, swap, split, zone, resize };
