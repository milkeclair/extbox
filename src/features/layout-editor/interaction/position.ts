import type { Position } from "../layout/flow/move";
import type { Box } from "../layout/geometry";

const edgeRatio = 0.22;
const edgeLimit = 72;

export function position(box: Box, point: { x: number; y: number }): Position {
	const width = Math.min(edgeLimit, box.width * edgeRatio);
	const height = Math.min(edgeLimit, box.height * edgeRatio);
	const distances: [Position, number][] = [
		["left", (point.x - box.x) / width],
		["right", (box.x + box.width - point.x) / width],
		["top", (point.y - box.y) / height],
		["bottom", (box.y + box.height - point.y) / height],
	];
	const [side, distance] = distances.sort(
		(first, second) => first[1] - second[1],
	)[0];

	return distance < 1 ? side : "center";
}
