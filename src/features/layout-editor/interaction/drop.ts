import type { Layout } from "../layout/canvas";
import { type Box, geometry } from "../layout/geometry";
import { detect } from "../selection/detect";
import { restriction } from "./restriction";

interface DropOptions {
	host: HTMLElement;
	items: HTMLElement[];
	initial: Layout;
	source: Box;
}

export function drop({ host, items, initial, source }: DropOptions) {
	return ({ clientX: x, clientY: y }: PointerEvent) => {
		const hit = detect({ x, y, host, ignore: items });
		const node = hit.path[hit.index];

		if (!node || restriction(initial.get(node))) {
			return;
		}

		const rect = geometry.snapshot(node.getBoundingClientRect());
		const [target, neighbor] = geometry.swap(source, rect);

		return { node, target, neighbor, label: "入れ替え" };
	};
}
