import { align } from "../layout/align";
import type { canvas, Layout } from "../layout/canvas";
import { type Box, geometry } from "../layout/geometry";
import { place } from "../layout/place";
import { drop } from "./drop";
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

type Session = DragOptions & {
	initial: Layout;
	boxes: Box[];
	area: Box;
	siblings: DOMRect[];
};

function resize(session: Session, edge: string, event: PointerEvent) {
	const { area, items, boxes, view, initial, start } = session;
	const next = new Map(initial);
	const delta = {
		dx: event.clientX - start.clientX,
		dy: event.clientY - start.clientY,
	};
	const targets = new Map<HTMLElement, Box>();
	const resized = geometry.resize(area, edge, delta, event.shiftKey);
	items.forEach((node, index) => {
		const box = boxes[index];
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

function movement(session: Session, event: PointerEvent, free: boolean) {
	const { start, area, siblings } = session;
	const dx = event.clientX - start.clientX;
	const dy = event.clientY - start.clientY;
	const horizontal = event.shiftKey && Math.abs(dx) > Math.abs(dy);
	const x = event.shiftKey && !horizontal ? 0 : dx;
	const y = horizontal ? 0 : dy;
	if (free) {
		return { x, y };
	}
	const snapped = snap({ ...area, x: area.x + x, y: area.y + y }, siblings);

	return { x: x + snapped.x, y: y + snapped.y };
}

function translate(
	session: Session,
	event: PointerEvent,
	hit: ReturnType<ReturnType<typeof drop>>,
	final: boolean,
) {
	const { initial, items, view, boxes, motion } = session;
	const { changed, proposal } = hit;
	const offset = movement(session, event, event.altKey || Boolean(proposal));
	const preview = new Map(initial);
	const result = new Map(initial);
	items.forEach((item, index) => {
		const box = boxes[index];
		const position = { ...box, x: box.x + offset.x, y: box.y + offset.y };
		preview.set(item, {
			...place(initial, item, box, position),
			z: 2147483600,
		});
		result.set(item, place(initial, item, box, proposal?.target ?? position));
	});

	// 分割中に相手の幅を変えると、判定に使う領域も動いてしまう。
	if (proposal?.zone === "swap") {
		preview.set(proposal.node, proposal.patch);
	}
	view.apply(preview, changed && motion, items);
	if (!proposal) {
		return { result, label: "自由移動　Alt で吸着を解除" };
	}
	const { target, node, neighbor, patch, zone } = proposal;
	result.set(node, patch);
	const destinations = new Map([
		[items[0], target],
		[node, neighbor],
	]);

	return {
		result:
			final && zone !== "swap" ? align(view, result, destinations) : result,
		target,
		label: labels[zone],
	};
}

export function drag(options: DragOptions) {
	const { items, view, host, edge } = options;
	view.stop();
	const initial = view.layout;
	const boxes = items.map((node) =>
		geometry.snapshot(node.getBoundingClientRect()),
	);
	const area = geometry.bounds(boxes);
	const siblings = Array.from(items[0].parentElement?.children ?? [])
		.filter((node) => node instanceof HTMLElement && !items.includes(node))
		.slice(0, 80)
		.map((node) => node.getBoundingClientRect());

	const session = { ...options, initial, boxes, area, siblings };
	const locate = drop(host, items, initial, boxes[0]);

	function move(
		event: PointerEvent,
		final = false,
	): { result: Layout; label: string; target?: Box } {
		if (edge) {
			return resize(session, edge, event);
		}

		return translate(session, event, locate(event), final);
	}

	return { move };
}
