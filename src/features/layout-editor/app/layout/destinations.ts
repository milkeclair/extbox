import type { Box } from "@web/geometry/snapshot";
import type { findDrop } from "./compute/move/drop";

type Drop = NonNullable<ReturnType<typeof findDrop>> & {
	node: Pick<HTMLElement, "isConnected">;
};

function intersects(first: Box, second: Box) {
	return (
		first.x < second.x + second.width &&
		second.x < first.x + first.width &&
		first.y < second.y + second.height &&
		second.y < first.y + first.height
	);
}

function area(box: Box) {
	return box.width * box.height;
}

export function destinations() {
	const visible: Drop[] = [];

	function list(drops: Drop[]) {
		clear();

		// 親と子を同時に表示すると同じ位置で交換と挿入が競合する。
		for (const drop of drops.sort(
			(first, second) => area(first.guide.box) - area(second.guide.box),
		)) {
			if (!visible.some(({ guide }) => intersects(guide.box, drop.guide.box))) {
				visible.push(drop);
			}
		}

		return visible.map(({ guide }) => guide);
	}

	function resolve(point: { x: number; y: number }) {
		const drop = visible.find(
			({ guide: { box } }) =>
				point.x >= box.x &&
				point.x < box.x + box.width &&
				point.y >= box.y &&
				point.y < box.y + box.height,
		);
		const zone = drop?.resolve(point);

		if (drop?.node.isConnected && zone) {
			return {
				preview: zone.preview,
				contains: (next: typeof point) =>
					drop.node.isConnected && zone.contains(next),
			};
		}
	}

	function clear() {
		visible.length = 0;
	}

	return { list, resolve, clear };
}
