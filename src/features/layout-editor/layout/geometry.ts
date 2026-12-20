const gap = 8;
const adjacentLimit = 64;
const edgeRatio = 0.18;
const splitWidth = 200;
const splitHeight = 150;

const midpoint = 0.5;
const minWidth = 88;
const minHeight = 60;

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
		Math.abs(source[start] + source[size] - target[start]) < adjacentLimit ||
		Math.abs(target[start] + target[size] - source[start]) < adjacentLimit;

	const area = adjacent ? bounds([source, target]) : target;
	const half = Math.floor((area[size] - gap) / 2);
	const first = { ...area, [size]: half };
	const last = { ...first, [start]: area[start] + half + gap };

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
		x: slot.x - (column.x - parent.x) + gap,
		y: Math.max(parent.y, side.y),
		width: slot.width - 2 * gap,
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

	if (margin > edgeRatio) {
		return "swap";
	}

	if (
		(margin === horizontal || margin === 1 - horizontal) &&
		box.width >= splitWidth
	) {
		return horizontal < midpoint ? "left" : "right";
	}

	if (box.height >= splitHeight) {
		return vertical < midpoint ? "top" : "bottom";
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

export const geometry = { docked, snapshot, bounds, swap, split, zone, resize };
