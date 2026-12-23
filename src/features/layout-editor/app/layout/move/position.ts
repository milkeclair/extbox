import type { Box } from "@web/geometry/snapshot";
import { inset } from "./inset";
import type { Position } from "./move";

export function position(box: Box, point: { x: number; y: number }): Position {
	const { width, height } = inset(box);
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
