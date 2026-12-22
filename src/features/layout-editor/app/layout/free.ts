import { boxBounds } from "@web/geometry/bounds";
import { resizeBox } from "@web/geometry/resize";
import { scale } from "@web/geometry/scale";
import { snapshot } from "@web/geometry/snapshot";
import type { Layout } from "./canvas";
import { place } from "./compute/resize/place";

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
				const patch = initial.get(node);
				result.set(node, { ...patch, box: { ...patch?.box, free: true } });
				place({ layout: result, node, from, to });
			}
		}

		return { result, targets, label: edge ? "サイズ変更" : "自由配置" };
	}

	return { move };
}
