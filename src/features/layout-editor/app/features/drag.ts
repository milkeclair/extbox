import type { canvas, Layout } from "./arrangement/canvas";
import { flowMembers } from "./arrangement/compute/members";
import { findDrop } from "./arrangement/compute/move/drop";
import { position } from "./arrangement/compute/move/position";
import { resizeDrag } from "./arrangement/compute/resize/drag";
import type { Box } from "./geometry/snapshot";
import { dropTarget } from "./selection/target";
import { tracksFor } from "./selection/track/forHost";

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

export function drag(options: DragOptions) {
	const { view, edge } = options;
	view.stop();

	if (edge) {
		return resizeDrag({
			items: options.items,
			start: options.start,
			edge,
			view,
			tracks: tracksFor(options.host),
		});
	}

	const initial = view.layout;
	const pick = dropTarget({
		host: options.host,
		items: options.items,
		managed: flowMembers(initial),
	});
	const locate = findDrop({ items: options.items, pick, initial });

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
