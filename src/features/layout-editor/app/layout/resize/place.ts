import type { Box } from "@web/geometry/snapshot";
import type { Patch } from "../render/canvas";

const sizeTolerance = 0.5;

interface PlaceOptions<ElementType> {
	layout: Map<ElementType, Patch>;
	node: ElementType;
	from: Box;
	to: Box;
}

export function place<ElementType>({
	layout,
	node,
	from,
	to,
}: PlaceOptions<ElementType>) {
	const base = layout.get(node) ?? {};

	const box = {
		...base.box,
		x: (base.box?.x ?? 0) + to.x - from.x,
		y: (base.box?.y ?? 0) + to.y - from.y,
		...(Math.abs(to.width - from.width) > sizeTolerance && {
			width: to.width,
		}),
		...(Math.abs(to.height - from.height) > sizeTolerance && {
			height: to.height,
		}),
	};
	layout.set(node, { ...base, box });
}
