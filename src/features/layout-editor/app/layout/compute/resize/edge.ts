import type { Box } from "../../snapshot";

const minWidth = 88;

const minHeight = 60;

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

export function resizeBox({
	box,
	edge,
	delta: { dx, dy },
	keepRatio,
}: ResizeOptions) {
	const newWidth = Math.max(
		minWidth,
		box.width + adjustment({ edge, start: "w", end: "e", delta: dx }),
	);
	const newHeight = Math.max(
		minHeight,
		box.height + adjustment({ edge, start: "n", end: "s", delta: dy }),
	);
	const scale = /[we]/.test(edge)
		? newWidth / box.width
		: newHeight / box.height;
	const width = keepRatio
		? box.width * Math.max(scale, minWidth / box.width, minHeight / box.height)
		: newWidth;
	const height = keepRatio ? (width * box.height) / box.width : newHeight;

	return {
		width,
		height,
		x: box.x + (edge.includes("w") ? box.width - width : 0),
		y: box.y + (edge.includes("n") ? box.height - height : 0),
	};
}
