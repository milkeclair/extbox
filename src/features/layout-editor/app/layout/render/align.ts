import type { Layout } from "../canvas";
import type { Box } from "../snapshot";

// Flex や Grid の再配置後に残ったずれだけを補正する。
export function align<T extends { getBoundingClientRect(): Box }>(
	layout: Layout<T>,
	targets: Map<T, Box>,
) {
	const adjusted = new Map(layout);

	for (const [node, target] of targets) {
		const actual = node.getBoundingClientRect();
		const patch = layout.get(node);
		const box = patch?.box;
		const x = (box?.x ?? 0) + target.x - actual.x;
		const y = (box?.y ?? 0) + target.y - actual.y;
		adjusted.set(node, { ...patch, box: { ...box, x, y } });
	}

	return adjusted;
}
