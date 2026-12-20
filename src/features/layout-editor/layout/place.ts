import type { Layout, Patch } from "./canvas";
import type { Box } from "./geometry";

export function place<ElementType>(
	layout: Layout<ElementType>,
	node: ElementType,
	from: Box,
	to: Box,
): Patch {
	const base = layout.get(node) ?? {};
	const scale = base.scale ?? 1;

	return {
		...base,
		x: (base.x ?? 0) + to.x - from.x,
		y: (base.y ?? 0) + to.y - from.y,
		...(Math.abs(to.width - from.width) > 0.5 && { width: to.width / scale }),
		...(Math.abs(to.height - from.height) > 0.5 && {
			height: to.height / scale,
		}),
	};
}
