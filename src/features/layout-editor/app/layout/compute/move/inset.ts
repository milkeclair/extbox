import type { Box } from "@web/geometry/snapshot";

const edgeRatio = 0.22;
const edgeLimit = 72;

export function inset(box: Box) {
	return {
		width: Math.min(edgeLimit, box.width * edgeRatio),
		height: Math.min(edgeLimit, box.height * edgeRatio),
	};
}
