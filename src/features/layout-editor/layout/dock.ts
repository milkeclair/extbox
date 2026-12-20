import { ancestors } from "../selection/ancestors";
import type { Layout } from "./canvas";
import { type Box, geometry } from "./geometry";
import { place } from "./place";

const columnWidth = 320;
const columnRatio = 0.4;
const minHeight = 180;
const bottomGap = 24;

const sidebarRatio = 0.3;
const topTolerance = 100;
const sidebarWidth = 180;

// 子要素を移し替えると iframe や入力状態がリセットされるため、元の親を保つ。
export function dock(item: HTMLElement, layout: Layout) {
	for (const main of ancestors(item.parentElement ?? undefined)) {
		const box = geometry.snapshot(main.getBoundingClientRect());

		if (box.width < columnWidth || box.height < innerHeight * columnRatio) {
			continue;
		}

		for (const side of [main.nextElementSibling, main.previousElementSibling]) {
			if (
				!(side instanceof HTMLElement) ||
				layout.get(side)?.locked ||
				layout.get(main)?.locked
			) {
				continue;
			}

			const other = neighbor(box, side);

			if (!other) {
				continue;
			}

			return (isLeft: boolean) => {
				const from = geometry.snapshot(item.getBoundingClientRect());
				const top = Math.max(box.y, other.y);
				const height = Math.max(
					minHeight,
					innerHeight - Math.max(0, top + scrollY) - bottomGap,
				);
				const { column, target } = geometry.docked({
					parent: box,
					side: other,
					isLeft,
					height,
				});
				const next = new Map(layout);
				next.set(main, place({ layout, node: main, from: box, to: column }));
				next.set(side, { ...layout.get(side), reserved: true, height });
				next.set(item, {
					...place({ layout, node: item, from, to: target }),
					scroll: true,
					z: 1,
				});

				return next;
			};
		}
	}
}

function neighbor(box: Box, side: HTMLElement) {
	const other = geometry.snapshot(side.getBoundingClientRect());

	if (
		other.width < sidebarWidth ||
		other.height < innerHeight * sidebarRatio ||
		Math.abs(other.y - box.y) > topTolerance
	) {
		return;
	}

	if (other.x + other.width > box.x + 1 && box.x + box.width > other.x + 1) {
		return;
	}

	return other;
}
