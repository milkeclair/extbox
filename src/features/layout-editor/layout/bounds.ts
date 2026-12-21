import type { Box } from "./geometry";

export function boxBounds(boxes: Box[]): Box {
	const x = Math.min(...boxes.map((target) => target.x));
	const y = Math.min(...boxes.map((target) => target.y));

	return {
		x,
		y,
		width: Math.max(...boxes.map((target) => target.x + target.width)) - x,
		height: Math.max(...boxes.map((target) => target.y + target.height)) - y,
	};
}
