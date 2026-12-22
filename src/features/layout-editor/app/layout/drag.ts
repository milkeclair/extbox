import { dwell } from "@ui/interactions/gesture/dwell";
import type { Box } from "@web/geometry/snapshot";
import type { Scope } from "../editor/ui/mode";
import type { canvas, Layout } from "./canvas";
import { flowMembers } from "./compute/members";
import type { Guide } from "./compute/move/drop";
import { resizeDrag } from "./compute/resize/preview";
import type { destinations } from "./destinations";
import { freeDrag } from "./free";
import { dropTarget } from "./selection/target";
import { tracksFor } from "./selection/track/forMode";

interface DragOptions {
	items: HTMLElement[];
	start: Pick<PointerEvent, "clientX" | "clientY">;
	edge?: string;
	display: {
		view: ReturnType<typeof canvas>;
		wake: () => void;
		resolve: ReturnType<typeof destinations>["resolve"];
	};
	host: Scope;
}

interface Preview {
	result: Layout;
	label: string;
	guide?: Guide;
	target?: Box;
	targets?: Map<HTMLElement, Box>;
}

function prepare(options: DragOptions) {
	const {
		display: { view },
		edge,
	} = options;
	view.stop();

	if (options.host.free) {
		return freeDrag({ ...options, initial: view.layout });
	}

	const { resize } = dropTarget({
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

	return placement(options.display);
}

export function drag(options: DragOptions) {
	const operation = prepare(options);
	const {
		display: { view },
		items,
	} = options;
	const initial = view.layout;
	function invalidate(reason?: "scroll") {
		if ("invalidate" in operation) {
			operation.invalidate?.(reason);
		}
	}

	function move(event: PointerEvent): Preview {
		if (items.some((node) => !node.isConnected)) {
			invalidate();
			view.apply(initial);

			return { result: initial, label: "対象が見つかりません" };
		}

		const preview: Preview = operation.move(event);

		if (view.layout === preview.result) {
			return preview;
		}

		const result = view.apply(preview.result, {
			shouldAnimate: !options.edge && !options.host.free,
			targets: preview.targets,
		});

		if (result) {
			return { ...preview, result };
		}

		if (options.edge) {
			return { result: view.layout, label: "これ以上サイズを変更できません" };
		}

		view.apply(initial);

		return { result: initial, label: "この位置には配置できません" };
	}

	return { move, invalidate };
}

function placement(display: DragOptions["display"]) {
	const { view } = display;
	const initial = view.layout;

	const countdown = dwell(display.resolve, display.wake);

	function move(event: PointerEvent): Preview {
		const next = countdown.move({ x: event.clientX, y: event.clientY });

		if (!next) {
			return {
				result: initial,
				label: "移動先の中央で入れ替え・端で挿入（1秒）",
			};
		}

		const { preview, ready } = next;

		if (ready) {
			return preview;
		}

		return {
			result: initial,
			guide: preview.guide,
			label: `1秒で${preview.label}`,
		};
	}

	function invalidate(reason?: "scroll") {
		countdown.invalidate();

		if (reason === "scroll" && view.layout !== initial) {
			view.apply(initial);
		}
	}

	return { move, invalidate };
}
