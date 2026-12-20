import { between } from "../layout/between";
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
	const parent = items[0].parentElement;

	if (!parent || items.some((item) => item.parentElement !== parent)) {
		return () => undefined;
	}

	const siblings = [...parent.children].filter(
		(node): node is HTMLElement =>
			node instanceof HTMLElement && !items.includes(node),
	);

	return ({ clientX: x, clientY: y }: PointerEvent) => {
		const hit = detect({ x, y, host, ignore: items });

		const node = hit.path.find(
			(candidate) => candidate.parentElement === parent,
		);

		if (!node || restriction(initial.get(node))) {
			return;
		}

		const rect = geometry.snapshot(node.getBoundingClientRect());
		const [target, neighbor] = geometry.swap(source, rect);

		const moves = new Map([[node, neighbor]]);

		for (const sibling of siblings) {
			if (sibling === node) {
				continue;
			}

			const box = geometry.snapshot(sibling.getBoundingClientRect());
			const shifted = between({ source, target: rect }, box);

			if (!shifted || !box.width || !box.height) {
				continue;
			}

			if (restriction(initial.get(sibling))) {
				return;
			}

			moves.set(sibling, shifted);
		}

		return { moves, target, label: "入れ替え" };
	};
}
