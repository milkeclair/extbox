import type { Scope } from "../editor/ui/mode";
import type { canvas, Layout } from "./canvas";
import { flowMembers } from "./compute/members";
import { findDrop } from "./compute/move/drop";
import { position } from "./compute/move/position";
import { resizeDrag } from "./compute/resize/preview";
import { dropTarget } from "./selection/target";
import { tracksFor } from "./selection/track/forMode";
import type { Box } from "./snapshot";

interface DragOptions {
	items: HTMLElement[];
	start: Pick<PointerEvent, "clientX" | "clientY">;
	edge?: string;
	display: { view: ReturnType<typeof canvas>; hasMotion: boolean };
	host: Scope;
}

interface Preview {
	result: Layout;
	label: string;
	target?: Box;
	targets?: Map<HTMLElement, Box>;
}

function prepare(options: DragOptions) {
	const {
		display: { view },
		edge,
	} = options;
	view.stop();
	const { pick, resize } = dropTarget({
		host: options.host,
		items: options.items,
		managed: flowMembers(view.layout),
	});

	if (edge) {
		const resizeOp = resizeDrag({
			items: options.items,
			edge,
			initial: view.layout,
			measurement: resize(),
			tracks: tracksFor(options.host),
		});

		return {
			move: (point: PointerEvent) =>
				resizeOp.move({
					dx: point.clientX - options.start.clientX,
					dy: point.clientY - options.start.clientY,
					keepRatio: point.shiftKey,
				}),
		};
	}

	const initial = view.layout;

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

		const point = { x: event.clientX, y: event.clientY };
		const target = pick(point);
		const next =
			target && findDrop({ items: options.items, initial, target, point });
		cache.preview = next;
		cache.contains = next && zoneCheck(next.zone, event);

		return (
			next ?? { result: initial, label: "移動先のブロックを選んでください" }
		);
	}

	return {
		move,
		invalidate() {
			cache.preview = undefined;
			cache.contains = undefined;
		},
	};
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

export function drag(options: DragOptions) {
	const operation = prepare(options);
	const {
		display: { view, hasMotion },
		items,
	} = options;
	const initial = view.layout;
	function invalidate() {
		operation.invalidate?.();
	}

	function move(event: PointerEvent): Preview {
		if (items.some((node) => !node.isConnected)) {
			view.apply(initial);

			return { result: initial, label: "対象が見つかりません" };
		}

		const preview: Preview = operation.move(event);

		if (view.layout === preview.result) {
			return preview;
		}

		const result = view.apply(preview.result, {
			shouldAnimate: !options.edge && hasMotion,
			targets: preview.targets,
		});

		if (result) {
			return { ...preview, result };
		}

		view.apply(initial);

		return { result: initial, label: "この位置には配置できません" };
	}

	return { move, invalidate };
}
