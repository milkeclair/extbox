import { align } from "../layout/align";
import type { canvas, Layout } from "../layout/canvas";
import { dock } from "../layout/dock";
import { type Box, geometry } from "../layout/geometry";
import { neighbor } from "../layout/neighbor";
import { place } from "../layout/place";
import { drop } from "./drop";

interface DragOptions {
	items: HTMLElement[];
	start: PointerEvent;
	edge?: string;
	view: ReturnType<typeof canvas>;
	host: HTMLElement;
}

interface Preview {
	result: Layout;
	label: string;
	target?: Box;
}

interface Placement {
	boxes: Map<HTMLElement, Box>;
	area: Box;
	target: Box;
}

// 複数選択はブロック間の比率を保ったまま配置先に収める。
function destinations({ boxes, area, target }: Placement) {
	const scaleX = target.width / area.width;
	const scaleY = target.height / area.height;
	const targets = new Map<HTMLElement, Box>();

	for (const [node, box] of boxes) {
		targets.set(node, {
			x: target.x + (box.x - area.x) * scaleX,
			y: target.y + (box.y - area.y) * scaleY,
			width: box.width * scaleX,
			height: box.height * scaleY,
		});
	}

	return targets;
}

interface Changes {
	view: DragOptions["view"];
	initial: Layout;
	boxes: Map<HTMLElement, Box>;
}

function prepare({ view, initial, boxes }: Changes) {
	return function apply(targets: Map<HTMLElement, Box>, isFinal: boolean) {
		if (!isFinal) {
			return initial;
		}

		const layout = new Map(initial);

		for (const [node, to] of targets) {
			const from =
				boxes.get(node) ?? geometry.snapshot(node.getBoundingClientRect());
			layout.set(node, place({ layout: initial, node, from, to }));
		}

		return align({ view, layout, targets });
	};
}

function measure({ items, view, host }: DragOptions) {
	const initial = view.layout;
	const boxes = new Map(
		items.map((node) => [
			node,
			geometry.snapshot(node.getBoundingClientRect()),
		]),
	);
	const area = geometry.bounds([...boxes.values()]);
	const locate = drop({ host, items, initial, source: area });
	const slot =
		items.length === 1
			? dock({ item: items[0], layout: initial, view })
			: undefined;

	const isDocked = items.some((item) => initial.get(item)?.docked);

	return { initial, boxes, area, locate, slot, isDocked };
}

type Measured = ReturnType<typeof measure>;

function resizeDrag(options: DragOptions, measured: Measured) {
	const { start, edge = "", view, items } = options;
	const { area, slot, boxes, isDocked, initial } = measured;
	const apply = prepare({ view, initial, boxes });
	const resizeNeighbor =
		items.length === 1
			? neighbor({ item: items[0], layout: initial, box: area })
			: undefined;

	function move(event: PointerEvent, isFinal = false): Preview {
		const delta = {
			dx: event.clientX - start.clientX,
			dy: event.clientY - start.clientY,
		};
		const target = geometry.resize({
			box: area,
			edge,
			delta,
			keepRatio: event.shiftKey,
		});

		if (slot && isDocked) {
			const plan = slot.arrange({
				isLeft: slot.isLeft,
				height: target.height,
				widthDelta: target.width - area.width,
			});

			return {
				target: plan.target,
				label: "サイズ変更",
				result: isFinal ? plan.commit() : initial,
			};
		}

		const pair = resizeNeighbor?.(target);
		const current = pair?.current ?? target;
		const targets = destinations({ boxes, area, target: current });

		if (pair && current.width !== area.width) {
			targets.set(pair.node, pair.adjacent);
		}

		return {
			result: apply(targets, isFinal),
			target: current,
			label: "サイズ変更",
		};
	}

	return { move };
}

export function drag(options: DragOptions) {
	const { view, edge } = options;
	view.stop();
	const measured = measure(options);
	const { initial, boxes, area, locate, slot, isDocked } = measured;

	if (edge) {
		return resizeDrag(options, measured);
	}

	const apply = prepare({ view, initial, boxes });
	const unchanged = {
		result: initial,
		label: "移動先のブロックを選んでください",
	};

	function move(event: PointerEvent, isFinal = false): Preview {
		const placement = slot?.preview(event);

		if (placement) {
			return {
				target: placement.target,
				label: placement.label,
				result: isFinal ? placement.commit() : initial,
			};
		}

		const hit = locate(event);

		if (!hit || isDocked) {
			return unchanged;
		}

		const targets = destinations({ boxes, area, target: hit.target });

		for (const [node, box] of hit.moves) {
			targets.set(node, box);
		}

		return {
			result: apply(targets, isFinal),
			target: hit.target,
			label: hit.label,
		};
	}

	return { move };
}
