import { align } from "../layout/align";
import type { canvas, Layout } from "../layout/canvas";
import { type Box, type Drop, geometry } from "../layout/geometry";
import { place } from "../layout/place";
import { detect } from "../selection/detect";
import { snap } from "./snap";

interface DragOptions {
	items: HTMLElement[];
	start: PointerEvent;
	edge?: string;
	view: ReturnType<typeof canvas>;
	host: HTMLElement;
	motion: boolean;
}

const labels = {
	left: "左に分割",
	right: "右に分割",
	top: "上に分割",
	bottom: "下に分割",
	swap: "入れ替え",
};

export function drag({ items, start, edge, view, host, motion }: DragOptions) {
	view.stop();
	const initial = view.layout;
	const boxes = items.map((node) =>
		geometry.snapshot(node.getBoundingClientRect()),
	);
	const area = geometry.bounds(boxes);
	const siblings = Array.from(items[0].parentElement?.children ?? [])
		.filter((node) => node instanceof HTMLElement && !items.includes(node))
		.slice(0, 80)
		.map((n) => n.getBoundingClientRect());
	const hover: {
		node?: HTMLElement;
		rect?: Box;
		zone?: Drop;
		preview?: Layout;
	} = {};

	function move(event: PointerEvent, final = false) {
		const { clientX: x, clientY: y, shiftKey, altKey } = event;
		const dx = x - start.clientX;
		const dy = y - start.clientY;
		const next = new Map(initial);
		if (edge) {
			const targets = new Map<HTMLElement, Box>();
			const resized = geometry.resize(area, edge, dx, dy, shiftKey);
			items.forEach((node, i) => {
				const box = boxes[i];
				const sx = resized.width / area.width;
				const sy = resized.height / area.height;
				const to = {
					x: resized.x + (box.x - area.x) * sx,
					y: resized.y + (box.y - area.y) * sy,
					width: box.width * sx,
					height: box.height * sy,
				};
				targets.set(node, to);
				next.set(node, place(initial, node, box, to));
			});
			const result = align(view, next, targets, true);
			view.apply(result);
			return { result, label: "サイズ変更　Shift で比率を固定" };
		}

		const inside =
			hover.rect &&
			x >= hover.rect.x &&
			y >= hover.rect.y &&
			x <= hover.rect.x + hover.rect.width &&
			y <= hover.rect.y + hover.rect.height;
		if (!inside || altKey) {
			const hit = detect(x, y, host, items);
			const candidate = hit.path[hit.index];
			const target =
				!altKey &&
				candidate &&
				!initial.get(candidate)?.locked &&
				items.length === 1
					? candidate
					: undefined;
			if (target !== hover.node) {
				hover.node = target;
				hover.rect = target
					? geometry.snapshot(target.getBoundingClientRect())
					: undefined;
				hover.zone = undefined;
			}
		}
		const rect = hover.rect;
		const node = hover.node;
		const edgeZone = rect && geometry.zone(rect, x, y, innerHeight);
		const proposal =
			rect && node && edgeZone
				? edgeZone === "swap"
					? geometry.swap(boxes[0], rect)
					: geometry.split(boxes[0], rect, edgeZone)
				: undefined;
		const change =
			hover.zone !== edgeZone || hover.preview?.keys().next().value !== node;
		if (proposal && node && rect && edgeZone === "swap") {
			if (change || !hover.preview) {
				hover.preview = new Map([
					[node, place(initial, node, rect, proposal[1])],
				]);
			}
			next.set(node, hover.preview.get(node) ?? {});
		} else {
			hover.preview = undefined;
		}
		hover.zone = edgeZone;

		const horizontal = shiftKey && Math.abs(dx) > Math.abs(dy);
		const offset = {
			x: shiftKey && !horizontal ? 0 : dx,
			y: horizontal ? 0 : dy,
		};
		const snapped =
			altKey || proposal
				? { x: 0, y: 0 }
				: snap(
						{ ...area, x: area.x + offset.x, y: area.y + offset.y },
						siblings,
					);
		items.forEach((item, i) => {
			const box = boxes[i];
			next.set(item, {
				...place(initial, item, box, {
					...box,
					x: box.x + offset.x + snapped.x,
					y: box.y + offset.y + snapped.y,
				}),
				z: 2147483600,
			});
		});
		view.apply(next, Boolean(change && motion), items);
		const result = new Map(next);
		// ドラッグ中に兄弟の幅を変えると、判定に使う領域まで動いてしまう。
		if (proposal && node && rect && edgeZone !== "swap") {
			result.set(node, place(initial, node, rect, proposal[1]));
		}
		items.forEach((item, i) => {
			const { z, ...patch } = next.get(item) ?? {};
			result.set(
				item,
				proposal
					? place(initial, item, boxes[i], proposal[0])
					: { ...patch, z: initial.get(item)?.z },
			);
		});
		const split = final && proposal && node && edgeZone !== "swap";
		return {
			result: split
				? align(
						view,
						result,
						new Map([
							[items[0], proposal[0]],
							[node, proposal[1]],
						]),
					)
				: result,
			target: proposal?.[0],
			label: edgeZone ? labels[edgeZone] : "自由移動　Alt で吸着を解除",
		};
	}
	return { move };
}
