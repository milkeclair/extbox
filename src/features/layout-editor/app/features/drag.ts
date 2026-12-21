import { align } from "./arrangement/align";
import type { canvas, Layout } from "./arrangement/canvas";
import { boxBounds } from "./arrangement/geometry/bounds";
import { type Box, snapshot } from "./arrangement/geometry/snapshot";
import { findDrop } from "./arrangement/move/drop";
import { position } from "./arrangement/move/position";
import { place } from "./arrangement/place";
import { divider } from "./arrangement/resize/divider";
import { resizeBox } from "./arrangement/resize/edge";
import { neighbor } from "./arrangement/resize/neighbor";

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
	return function apply(
		targets: Map<HTMLElement, Box>,
		{ isManaged = false } = {},
	) {
		const layout = new Map(initial);

		for (const [node, to] of targets) {
			const from = boxes.get(node) ?? snapshot(node.getBoundingClientRect());
			place({ layout, node, from, to });
		}

		return isManaged ? layout : align({ view, layout, targets });
	};
}

function measure(items: HTMLElement[], initial: Layout) {
	const boxes = new Map(
		items.map((node) => [node, snapshot(node.getBoundingClientRect())]),
	);
	const area = boxBounds([...boxes.values()]);

	return { initial, boxes, area };
}

type Measured = ReturnType<typeof measure>;

function resizeDrag(options: DragOptions, measured: Measured) {
	const { start, edge = "", view, items } = options;
	const { area, boxes, initial } = measured;
	const apply = prepare({ view, initial, boxes });
	const boundary = divider({
		host: options.host,
		items,
		layout: initial,
		edge,
	});
	const resizeNeighbor =
		!boundary && items.length === 1
			? neighbor({ edge, item: items[0], layout: initial, box: area })
			: undefined;

	function move(event: PointerEvent): Preview {
		const delta = {
			dx: event.clientX - start.clientX,
			dy: event.clientY - start.clientY,
		};
		const target = resizeBox({
			box: area,
			edge,
			delta,
			keepRatio: event.shiftKey,
		});

		if (boundary) {
			const preview = boundary(delta);

			if (preview) {
				return { ...preview, label: "サイズ変更" };
			}

			const result = apply(destinations({ boxes, area, target }), {
				isManaged: true,
			});

			return { result, target, label: "サイズ変更" };
		}

		const pair = resizeNeighbor?.(target);
		const current = pair?.current ?? target;
		const targets = destinations({ boxes, area, target: current });

		if (pair && current.width !== area.width) {
			targets.set(pair.node, pair.adjacent);
		}

		return {
			result: apply(targets),
			target: current,
			label: "サイズ変更",
		};
	}

	return { move };
}

export function drag(options: DragOptions) {
	const { view, edge } = options;
	view.stop();
	const measured = measure(options.items, options.view.layout);

	if (edge) {
		return resizeDrag(options, measured);
	}

	const { initial } = measured;
	const locate = findDrop({ ...options, initial });

	const cache: {
		preview?: Preview;
		contains?: (event: PointerEvent) => boolean;
	} = {};

	function move(event: PointerEvent): Preview {
		if (cache.preview && cache.contains?.(event)) {
			return cache.preview;
		}

		// 入れ替えた要素が再び移動先にならないよう、判定はドラッグ開始時の配置で行う。
		if (view.layout !== initial) {
			view.apply(initial);
		}

		const next = locate(event);
		cache.preview = next;
		cache.contains = next && zoneCheck(next.zone, event);

		return (
			next ?? { result: initial, label: "移動先のブロックを選んでください" }
		);
	}

	return { move };
}

function zoneCheck(box: Box, event: PointerEvent) {
	const side = position(box, { x: event.clientX, y: event.clientY });

	return ({ clientX: x, clientY: y }: PointerEvent) =>
		x >= box.x &&
		y >= box.y &&
		x < box.x + box.width &&
		y < box.y + box.height &&
		side === position(box, { x, y });
}
