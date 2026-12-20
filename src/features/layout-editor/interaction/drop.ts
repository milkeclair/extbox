import type { Layout, Patch } from "../layout/canvas";
import { type Box, type Drop, geometry } from "../layout/geometry";
import { place } from "../layout/place";
import { detect } from "../selection/detect";

interface Proposal {
	node: HTMLElement;
	zone: Drop;
	target: Box;
	neighbor: Box;
	patch: Patch;
}

export interface DropResult {
	changed: boolean;
	proposal?: Proposal;
}

interface Candidate {
	node: HTMLElement;
	rect: Box;
	zone?: Drop;
	preview?: Patch;
}

interface ContainsOptions {
	rect: Box;
	x: number;
	y: number;
}

function contains({ rect, x, y }: ContainsOptions) {
	return (
		x >= rect.x &&
		y >= rect.y &&
		x <= rect.x + rect.width &&
		y <= rect.y + rect.height
	);
}

interface DropOptions {
	host: HTMLElement;
	items: HTMLElement[];
	initial: Layout;
	source: Box;
}

// 入れ替えの途中で移動した相手を見失わないよう、最初に当たった領域で判定する。
export function drop({ host, items, initial, source }: DropOptions) {
	const hover: { candidate?: Candidate } = {};
	function find(x: number, y: number) {
		const previous = hover.candidate;

		if (previous && contains({ rect: previous.rect, x, y })) {
			return previous;
		}

		const hit = detect({ x, y, host, ignore: items });
		const node = hit.path[hit.index];

		if (!node || initial.get(node)?.locked) {
			return;
		}

		return { node, rect: geometry.snapshot(node.getBoundingClientRect()) };
	}

	return ({ clientX: x, clientY: y, altKey }: PointerEvent): DropResult => {
		const previous = hover.candidate;
		hover.candidate = altKey || items.length !== 1 ? undefined : find(x, y);
		const candidate: Candidate | undefined = hover.candidate;

		if (!candidate) {
			return { changed: Boolean(previous) };
		}

		const { node, rect } = candidate;
		const zone = geometry.zone({
			box: rect,
			x,
			y,
			viewportHeight: innerHeight,
		});
		const changed = previous !== candidate || candidate.zone !== zone;
		const [target, neighbor] =
			zone === "swap"
				? geometry.swap(source, rect)
				: geometry.split({ source, target: rect, edge: zone });
		candidate.zone = zone;

		if (changed || !candidate.preview) {
			candidate.preview = place({
				layout: initial,
				node,
				from: rect,
				to: neighbor,
			});
		}

		return {
			changed,
			proposal: { node, zone, target, neighbor, patch: candidate.preview },
		};
	};
}
