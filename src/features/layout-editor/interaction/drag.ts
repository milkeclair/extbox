import { align } from "../layout/align";
import type { canvas, Layout } from "../layout/canvas";
import { type Box, geometry } from "../layout/geometry";
import { place } from "../layout/place";
import { type DropResult, drop } from "./drop";
import { snap } from "./snap";

const snapLimit = 80;
const dragLayer = 2147483600;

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

interface Session extends DragOptions {
	initial: Layout;
	boxes: Box[];
	area: Box;
	siblings: DOMRect[];
}

interface Preview {
	result: Layout;
	label: string;
	target?: Box;
}

interface ResizeOptions {
	session: Session;
	edge: string;
	event: PointerEvent;
}

function resize({ session, edge, event }: ResizeOptions) {
	const { area, items, boxes, view, initial, start } = session;
	const next = new Map(initial);
	const delta = {
		dx: event.clientX - start.clientX,
		dy: event.clientY - start.clientY,
	};

	const targets = new Map<HTMLElement, Box>();
	const resized = geometry.resize({
		box: area,
		edge,
		delta,
		keepRatio: event.shiftKey,
	});
	const scaleX = resized.width / area.width;
	const scaleY = resized.height / area.height;

	items.forEach((node, index) => {
		const box = boxes[index];
		const to = {
			x: resized.x + (box.x - area.x) * scaleX,
			y: resized.y + (box.y - area.y) * scaleY,
			width: box.width * scaleX,
			height: box.height * scaleY,
		};
		targets.set(node, to);
		next.set(node, place({ layout: initial, node, from: box, to }));
	});

	const result = align({ view, layout: next, targets, isPreview: true });
	view.apply(result);

	return { result, label: "サイズ変更　Shift で比率を固定" };
}

interface MovementOptions {
	session: Session;
	event: PointerEvent;
	isFree: boolean;
}

function movement({ session, event, isFree }: MovementOptions) {
	const { start, area, siblings } = session;
	const dx = event.clientX - start.clientX;
	const dy = event.clientY - start.clientY;

	const horizontal = event.shiftKey && Math.abs(dx) > Math.abs(dy);
	const x = event.shiftKey && !horizontal ? 0 : dx;
	const y = horizontal ? 0 : dy;

	if (isFree) {
		return { x, y };
	}

	const snapped = snap({ ...area, x: area.x + x, y: area.y + y }, siblings);

	return { x: x + snapped.x, y: y + snapped.y };
}

interface Translation {
	session: Session;
	event: PointerEvent;
	hit: DropResult;
	isFinal: boolean;
}

function translate({ session, event, hit, isFinal }: Translation) {
	const { initial, items, view, boxes, motion } = session;
	const { changed, proposal } = hit;
	const offset = movement({
		session,
		event,
		isFree: event.altKey || Boolean(proposal),
	});
	const preview = new Map(initial);
	const result = new Map(initial);
	items.forEach((item, index) => {
		const box = boxes[index];
		const position = { ...box, x: box.x + offset.x, y: box.y + offset.y };
		preview.set(item, {
			...place({ layout: initial, node: item, from: box, to: position }),
			z: dragLayer,
		});
		result.set(
			item,
			place({
				layout: initial,
				node: item,
				from: box,
				to: proposal?.target ?? position,
			}),
		);
	});

	// 分割中に相手の幅を変えると、判定に使う領域も動いてしまう。
	if (proposal?.zone === "swap") {
		preview.set(proposal.node, proposal.patch);
	}

	view.apply(preview, { shouldAnimate: changed && motion, dragging: items });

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
			isFinal && zone !== "swap"
				? align({ view, layout: result, targets: destinations })
				: result,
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
		.slice(0, snapLimit)
		.map((node) => node.getBoundingClientRect());

	const session = { ...options, initial, boxes, area, siblings };
	const locate = drop({ host, items, initial, source: boxes[0] });

	function move(event: PointerEvent, isFinal = false): Preview {
		if (edge) {
			return resize({ session, edge, event });
		}

		return translate({ session, event, hit: locate(event), isFinal });
	}

	return { move };
}
