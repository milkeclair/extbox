import type { Box } from "@web/geometry/snapshot";
import type { Layout, Patch } from "../canvas";

// Flex や Grid の再配置後に残ったずれだけを補正する。
export function align<T extends { getBoundingClientRect(): Box }>(
	layout: Layout<T>,
	targets: Map<T, Box>,
) {
	const adjusted = new Map<T, Patch>();

	for (const [node, target] of targets) {
		const actual = node.getBoundingClientRect();

		if (actual.x === target.x && actual.y === target.y) {
			continue;
		}

		const patch = layout.get(node);
		const box = patch?.box;
		const x = (box?.x ?? 0) + target.x - actual.x;
		const y = (box?.y ?? 0) + target.y - actual.y;
		adjusted.set(node, { ...patch, box: { ...box, x, y } });
	}

	return adjusted.size ? new Map([...layout, ...adjusted]) : layout;
}
