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

function split(a: Box, b: Box, edge: Exclude<Drop, "swap">): [Box, Box] {
	const horizontal = edge === "left" || edge === "right";
	const size = horizontal ? "width" : "height";
	const start = horizontal ? "x" : "y";
	const adjacent =
		Math.abs(a[start] + a[size] - b[start]) < 64 ||
		Math.abs(b[start] + b[size] - a[start]) < 64;
	const area = adjacent ? bounds([a, b]) : b;
	const half = Math.floor((area[size] - 8) / 2);
	const first = { ...area, [size]: half };
	const last = { ...first, [start]: area[start] + half + 8 };
	return edge === "left" || edge === "top" ? [first, last] : [last, first];
}

function bounds(boxes: Box[]): Box {
	const x = Math.min(...boxes.map((b) => b.x));
	const y = Math.min(...boxes.map((b) => b.y));
	return {
		x,
		y,
		width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
		height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
	};
}

function swap(a: Box, b: Box): [Box, Box] {
	// 幅が異なる左右のパネルでも、外側の端と間隔は維持する。
	if (a.x + a.width <= b.x + 1) {
		return [
			{ ...a, x: b.x + b.width - a.width },
			{ ...b, x: a.x },
		];
	}
	if (b.x + b.width <= a.x + 1) {
		return [
			{ ...a, x: b.x },
			{ ...b, x: a.x + a.width - b.width },
		];
	}
	if (a.y + a.height <= b.y + 1) {
		return [
			{ ...a, y: b.y + b.height - a.height },
			{ ...b, y: a.y },
		];
	}
	if (b.y + b.height <= a.y + 1) {
		return [
			{ ...a, y: b.y },
			{ ...b, y: a.y + a.height - b.height },
		];
	}
	return [b, a];
}

function docked(parent: Box, side: Box, left: boolean, height: number) {
	const [column, slot] =
		side.x < parent.x === left ? [parent, side] : swap(parent, side);
	const target = {
		x: slot.x - (column.x - parent.x) + 8,
		y: Math.max(parent.y, side.y),
		width: slot.width - 16,
		height,
	};
	return { column, target };
}

function zone(box: Box, x: number, y: number, viewportHeight = Infinity): Drop {
	const u = (x - box.x) / box.width;
	// 長いコメント欄でも、見えている範囲の中央へ落とせば交換できる。
	const top = Math.max(0, box.y);
	const height = Math.min(viewportHeight, box.y + box.height) - top;
	const v = (y - top) / height;
	const margin = Math.min(u, 1 - u, v, 1 - v);
	if (margin > 0.18) {
		return "swap";
	}
	if ((margin === u || margin === 1 - u) && box.width >= 200) {
		return u < 0.5 ? "left" : "right";
	}
	if (box.height >= 150) {
		return v < 0.5 ? "top" : "bottom";
	}
	return "swap";
}

function resize(
	box: Box,
	edge: string,
	dx: number,
	dy: number,
	ratio: boolean,
) {
	const w = Math.max(
		88,
		box.width + (edge.includes("w") ? -dx : edge.includes("e") ? dx : 0),
	);
	const h = Math.max(
		60,
		box.height + (edge.includes("n") ? -dy : edge.includes("s") ? dy : 0),
	);
	const width = ratio && !/[we]/.test(edge) ? (h * box.width) / box.height : w;
	const height = ratio ? (width * box.height) / box.width : h;
	return {
		width,
		height,
		x: box.x + (edge.includes("w") ? box.width - width : 0),
		y: box.y + (edge.includes("n") ? box.height - height : 0),
	};
}

export const geometry = { docked, snapshot, bounds, swap, split, zone, resize };
