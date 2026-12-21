import { boxBounds } from "./bounds";
import type { Layout } from "./canvas";
import { resizeBox } from "./compute/resize/edge";
import { place } from "./compute/resize/place";
import { scale } from "./compute/resize/scale";
import { snapshot } from "./snapshot";

interface Options {
	initial: Layout;
	items: HTMLElement[];
	start: Pick<PointerEvent, "clientX" | "clientY">;
	edge?: string;
}

export function freeDrag({ initial, items, start, edge }: Options) {
	const boxes = new Map(
		items.map((node) => [node, snapshot(node.getBoundingClientRect())]),
	);
	const area = boxBounds([...boxes.values()]);

	function move(event: PointerEvent) {
		const dx = event.clientX - start.clientX;
		const dy = event.clientY - start.clientY;
		const target = edge
			? resizeBox({
					box: area,
					edge,
					delta: { dx, dy },
					keepRatio: event.shiftKey,
				})
			: { ...area, x: area.x + dx, y: area.y + dy };
		const targets = scale({ boxes, area, target });
		const result = new Map(initial);

		for (const [node, from] of boxes) {
			const to = targets.get(node);

			if (to) {
				result.set(node, { ...initial.get(node), free: true });
				place({ layout: result, node, from, to });
			}
		}

		return { result, targets, label: edge ? "サイズ変更" : "自由配置" };
	}

	return { move };
}
