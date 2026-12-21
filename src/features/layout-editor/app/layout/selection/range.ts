import type { Scope } from "../../editor/ui/mode";
import { detect } from "./detect";
import { trackMembers } from "./track/members";

const inset = 0.15;
const center = 0.5;
const farEdge = 0.85;
const samples = [inset, center, farEdge];

export function range(
	host: Scope,
	{ x, y, right, bottom }: Pick<DOMRect, "x" | "y" | "right" | "bottom">,
) {
	const candidates = new Set<HTMLElement>();

	for (const dx of samples) {
		for (const dy of samples) {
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
				trackMembers(host, node).forEach((item) => {
					candidates.add(item);
				});
			}
		}
	}

	return [...candidates];
}
