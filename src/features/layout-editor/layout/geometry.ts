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

export const geometry = { snapshot, bounds, resize };
