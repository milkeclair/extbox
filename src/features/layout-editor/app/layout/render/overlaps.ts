import type { Box } from "@web/geometry/snapshot";

export function overlaps(first: Box, second: Box) {
	return (
		Math.min(first.x + first.width, second.x + second.width) -
			Math.max(first.x, second.x) >
			1 &&
		Math.min(first.y + first.height, second.y + second.height) -
			Math.max(first.y, second.y) >
			1
	);
}
