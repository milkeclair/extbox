import type { Box } from "@web/geometry/snapshot";
import type { Layout } from "../canvas";
import { fits } from "./fits";
import { overlaps } from "./overlaps";

export function matches(
	layout: Layout,
	{
		planned,
		targets = planned,
	}: {
		planned: Map<HTMLElement, Box>;
		targets?: Map<HTMLElement, Box>;
	},
) {
	const boxes: Box[] = [];

	for (const [node, target] of targets) {
		if (layout.get(node)?.hidden) {
			continue;
		}

		const actual = node.getBoundingClientRect();
		const size = planned.has(node) ? target : layout.get(node)?.box;

		if (!fits(actual, { target, size })) {
			return false;
		}

		if (layout.get(node)?.box?.free) {
			continue;
		}

		if (boxes.some((box) => overlaps(actual, box))) {
			return false;
		}

		boxes.push(actual);
	}

	return true;
}
