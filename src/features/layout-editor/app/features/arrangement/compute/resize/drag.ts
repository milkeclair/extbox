import { boxBounds } from "../../../geometry/bounds";
import { type Box, snapshot } from "../../../geometry/snapshot";
import type { canvas, Layout } from "../../canvas";
import type { Tracks } from "../collect";
import { align } from "./align";
import { divider } from "./divider";
import { resizeBox } from "./edge";
import { neighbor } from "./neighbor";
import { place } from "./place";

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
	view: ReturnType<typeof canvas>;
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

interface ResizeOptions {
	items: HTMLElement[];
	start: PointerEvent;
	edge: string;
	view: ReturnType<typeof canvas>;
	tracks?: Tracks;
}

export function resizeDrag({
	items,
	start,
	edge,
	view,
	tracks,
}: ResizeOptions) {
	const { area, boxes, initial } = measure(items, view.layout);
	const apply = prepare({ view, initial, boxes });
	const boundary = divider({
		tracks,
		items,
		layout: initial,
		edge,
	});
	const resizeNeighbor =
		!boundary && items.length === 1
			? neighbor({ edge, item: items[0], layout: initial, box: area })
			: undefined;

	function move(event: PointerEvent) {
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
