import type { Scope } from "../editor/ui/mode";
import type { canvas, Layout } from "./canvas";
import { flowMembers } from "./compute/members";
import { findDrop, type Guide } from "./compute/move/drop";
import { resizeDrag } from "./compute/resize/preview";
import { dwell } from "./dwell";
import { dropTarget } from "./selection/target";
import { tracksFor } from "./selection/track/forMode";
import type { Box } from "./snapshot";

interface DragOptions {
	items: HTMLElement[];
	start: Pick<PointerEvent, "clientX" | "clientY">;
	edge?: string;
	display: {
		view: ReturnType<typeof canvas>;
		hasMotion: boolean;
		wake: () => void;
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

	const countdown = dwell((point) => {
		// 判定は交換後の見た目に追従させず、掴んだ時点の配置で行う。
		if (view.layout !== initial) {
			view.apply(initial);
		}

		const target = pick(point);
		const drop = target && findDrop({ target, items: options.items, initial });

		if (!drop || !target) {
			return;
		}

		const zone = drop.resolve(point);

		if (zone) {
			return {
				preview: zone.preview,
				contains: (next) => target.node.isConnected && zone.contains(next),
			};
		}
	}, options.display.wake);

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

	return { move, invalidate: countdown.invalidate };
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
			invalidate();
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
