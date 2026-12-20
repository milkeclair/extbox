import { ancestors } from "../selection/ancestors";
import { align } from "./align";
import type { canvas, Layout } from "./canvas";
import { type Box, geometry } from "./geometry";
import { place } from "./place";

const columnWidth = 320;
const sidebarWidth = 180;
const topTolerance = 100;
const minHeight = 180;
const heightRatio = 0.55;

interface Columns {
	main: HTMLElement;
	side: HTMLElement;
	parent: Box;
	sidebar: Box;
}

function isNeighbor(parent: Box, sidebar: Box) {
	const apart =
		sidebar.x + sidebar.width <= parent.x + 1 ||
		parent.x + parent.width <= sidebar.x + 1;

	return (
		apart &&
		sidebar.width >= sidebarWidth &&
		sidebar.height >= minHeight &&
		Math.abs(sidebar.y - parent.y) <= topTolerance
	);
}

function columns(item: HTMLElement, layout: Layout): Columns | undefined {
	for (const main of ancestors(item.parentElement ?? undefined)) {
		const parent = geometry.snapshot(main.getBoundingClientRect());

		if (parent.width < columnWidth || layout.get(main)?.locked) {
			continue;
		}

		for (const side of [main.nextElementSibling, main.previousElementSibling]) {
			if (!(side instanceof HTMLElement) || layout.get(side)?.locked) {
				continue;
			}

			const sidebar = geometry.snapshot(side.getBoundingClientRect());
			// 前回押し下げた分を引き、左右を往復してもサイドバーが下がり続けないようにする。
			sidebar.y -= layout.get(side)?.inset ?? 0;

			if (isNeighbor(parent, sidebar)) {
				return { main, side, parent, sidebar };
			}
		}
	}
}

interface Placement {
	isLeft: boolean;
	height?: number;
	widthDelta?: number;
}

interface Options {
	item: HTMLElement;
	layout: Layout;
	view: ReturnType<typeof canvas>;
}

function arrange(options: Options, pair: Columns) {
	const { main, side, parent, sidebar } = pair;
	const { layout, item, view } = options;
	const from = geometry.snapshot(item.getBoundingClientRect());
	const height =
		layout.get(item)?.height ??
		Math.max(minHeight, Math.min(from.height, innerHeight * heightRatio));

	const inset = layout.get(side)?.inset ?? 0;
	const sideBox = { ...sidebar, y: sidebar.y + inset };

	return ({
		isLeft,
		height: requested = height,
		widthDelta = 0,
	}: Placement) => {
		const width = Math.max(
			sidebarWidth,
			Math.min(
				sidebar.width + widthDelta,
				parent.width + sidebar.width - columnWidth,
			),
		);
		const { column, target, suggestions } = geometry.docked({
			parent,
			side: sidebar,
			isLeft,
			height: Math.max(minHeight, requested),
			width,
		});
		const next = new Map(layout);

		next.set(main, {
			...place({ layout, node: main, from: parent, to: column }),
			column: true,
		});
		next.set(side, {
			...place({ layout, node: side, from: sideBox, to: suggestions }),
			inset: suggestions.y - sidebar.y,
		});
		next.set(item, {
			...place({ layout, node: item, from, to: target }),
			scroll: true,
			docked: true,
		});

		const targets = new Map([
			[main, column],
			[side, suggestions],
			[item, target],
		]);
		const commit = () =>
			align({ view, layout: next, targets, parentOf: new Map([[item, main]]) });

		return { commit, target, label: isLeft ? "左に配置" : "右に配置" };
	};
}

export function dock(options: Options) {
	const { item, layout } = options;
	const pair = columns(item, layout);

	if (!pair || layout.get(item)?.locked) {
		return;
	}

	const { side, parent, sidebar } = pair;
	const isDocked = layout.get(item)?.docked;

	// 列の先頭にあるプレーヤーやチャットは、下から横へ移す対象に含めない。
	if (
		!isDocked &&
		(layout.get(side)?.inset ||
			item.getBoundingClientRect().top < parent.y + minHeight)
	) {
		return;
	}

	const isLeft = sidebar.x < parent.x;
	const placePanel = arrange(options, pair);

	function preview(event: PointerEvent) {
		const x = event.clientX;
		const top = Math.max(0, parent.y, sidebar.y);
		const left = Math.min(parent.x, sidebar.x);
		const right = Math.max(parent.x + parent.width, sidebar.x + sidebar.width);

		if (
			x < left ||
			x > right ||
			event.clientY < top ||
			event.clientY > top + innerHeight
		) {
			return;
		}

		const overMain = x >= parent.x && x <= parent.x + parent.width;

		if (!isDocked && (x < sidebar.x || x > sidebar.x + sidebar.width)) {
			return;
		}

		if (isDocked && overMain) {
			return placePanel({ isLeft: !isLeft });
		}

		return placePanel({ isLeft: x < parent.x + parent.width / 2 });
	}

	return { arrange: placePanel, preview, isLeft };
}
