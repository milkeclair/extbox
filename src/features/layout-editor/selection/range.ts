import { detect } from "./detect";
export function range(
	host: HTMLElement,
	{ x, y, right, bottom }: Pick<DOMRect, "x" | "y" | "right" | "bottom">,
) {
	const candidates = new Set<HTMLElement>();
	for (const dx of [0.15, 0.5, 0.85]) {
		for (const dy of [0.15, 0.5, 0.85]) {
			const hit = detect({
				x: x + (right - x) * dx,
				y: y + (bottom - y) * dy,
				host,
			});
			const node = hit.path[hit.index];
			if (
				node &&
				![...candidates].some((el) => el.contains(node) || node.contains(el))
			) {
				candidates.add(node);
			}
		}
	}

	return [...candidates];
}
