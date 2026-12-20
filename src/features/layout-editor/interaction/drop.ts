import type { Layout, Patch } from "../layout/canvas";
import { type Box, type Drop, geometry } from "../layout/geometry";
import { place } from "../layout/place";
import { detect } from "../selection/detect";

interface Candidate {
	node: HTMLElement;
	rect: Box;
	zone?: Drop;
	preview?: Patch;
}

function contains(rect: Box, x: number, y: number) {
	return (
		x >= rect.x &&
		y >= rect.y &&
		x <= rect.x + rect.width &&
		y <= rect.y + rect.height
	);
}

// 入れ替えの途中で移動した相手を見失わないよう、最初に当たった領域で判定する。
export function drop(
	host: HTMLElement,
	items: HTMLElement[],
	initial: Layout,
	source: Box,
) {
	const hover: { candidate?: Candidate } = {};
	function find(x: number, y: number) {
		const previous = hover.candidate;
		if (previous && contains(previous.rect, x, y)) {
			return previous;
		}
		const hit = detect(x, y, host, items);
		const node = hit.path[hit.index];
		if (!node || initial.get(node)?.locked) {
			return;
		}

		return { node, rect: geometry.snapshot(node.getBoundingClientRect()) };
	}

	return ({ clientX: x, clientY: y, altKey }: PointerEvent) => {
		const previous = hover.candidate;
		hover.candidate = altKey || items.length !== 1 ? undefined : find(x, y);
		const candidate: Candidate | undefined = hover.candidate;
		if (!candidate) {
			return { changed: Boolean(previous) };
		}
		const { node, rect } = candidate;
		const zone = geometry.zone(rect, x, y, innerHeight);
		const changed = previous !== candidate || candidate.zone !== zone;
		const [target, neighbor] =
			zone === "swap"
				? geometry.swap(source, rect)
				: geometry.split(source, rect, zone);
		candidate.zone = zone;
		if (changed || !candidate.preview) {
			candidate.preview = place(initial, node, rect, neighbor);
		}

		return {
			changed,
			proposal: { node, zone, target, neighbor, patch: candidate.preview },
		};
	};
}
