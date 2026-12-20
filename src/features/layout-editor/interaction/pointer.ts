import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import type { canvas, Layout } from "../layout/canvas";
import { detect } from "../selection/detect";
import { range } from "../selection/range";
import { drag } from "./drag";

interface Controls {
	ui: Surface;
	view: ReturnType<typeof canvas>;
	motion: boolean;
	selection: HTMLElement[];
	select: (items: HTMLElement[]) => void;
	commit: (layout: Layout) => void;
}
export function pointer({
	ui,
	view,
	motion,
	selection,
	select,
	commit,
}: Controls) {
	const { layer, host } = ui;
	const hover = { path: [] as HTMLElement[], index: 0, x: -1, y: -1 };
	const gesture: {
		start?: PointerEvent;
		move?: ReturnType<typeof drag>["move"];
		result?: Layout;
		edge?: string;
		frame?: number;
	} = {};

	function pick(x: number, y: number) {
		if (Math.abs(hover.x - x) + Math.abs(hover.y - y) > 3) {
			Object.assign(hover, detect(x, y, host), { x, y });
		}
		return hover.path[hover.index];
	}

	layer.onwheel = (event) => {
		if (gesture.start) {
			return;
		}
		if (event.altKey) {
			event.preventDefault();
			window.scrollBy(0, event.deltaY);
			return;
		}
		event.preventDefault();
		pick(event.clientX, event.clientY);
		hover.index = Math.max(
			0,
			Math.min(hover.path.length - 1, hover.index - Math.sign(event.deltaY)),
		);
		const node = hover.path[hover.index];
		if (!node) {
			return;
		}
		outline(ui, [node], true);
		ui.say(
			hover.path
				.slice(hover.index, hover.index + 4)
				.reverse()
				.map((el) => el.localName + (el.id ? `#${el.id}` : ""))
				.join(" › "),
		);
	};

	layer.onpointerdown = (event) => {
		if (event.button !== 0 || gesture.start) {
			return;
		}
		event.preventDefault();
		layer.focus({ preventScroll: true });
		const edge =
			event.target instanceof HTMLElement
				? event.target.dataset.edge
				: undefined;
		const under = selection.find((item) => {
			const b = item.getBoundingClientRect();
			return (
				event.clientX >= b.left &&
				event.clientX < b.right &&
				event.clientY >= b.top &&
				event.clientY < b.bottom
			);
		});
		const node = edge ? selection[0] : pick(event.clientX, event.clientY);
		if ((event.ctrlKey || event.metaKey || (!node && !under)) && !edge) {
			gesture.edge = "range";
		} else if (!edge) {
			const item = node ?? under;
			if (!item) {
				return;
			}
			const group = view.layout.get(item)?.group;
			const members = group
				? [...view.layout.keys()].filter(
						(n) => view.layout.get(n)?.group === group,
					)
				: [item];
			if (event.shiftKey) {
				const others = selection.filter(
					(n) => !members.some((m) => m.contains(n) || n.contains(m)),
				);
				select(selection.includes(item) ? others : [...others, ...members]);
				return;
			}
			if (!under || !selection.includes(item)) {
				select(members);
			}
		}
		if (edge) {
			gesture.edge = edge;
		}
		if (
			gesture.edge !== "range" &&
			selection.some((n) => view.layout.get(n)?.locked)
		) {
			gesture.edge = undefined;
			ui.say("位置を固定中です。調整から解除できます");
			return;
		}
		gesture.start = event;
		layer.setPointerCapture(event.pointerId);
	};

	function update(event: PointerEvent) {
		const { start, edge } = gesture;
		if (!start) {
			if (event.target !== layer) {
				return;
			}
			const node = pick(event.clientX, event.clientY);
			if (!selection.length) {
				outline(ui, node ? [node] : [], true);
			} else if (node && !selection.includes(node)) {
				outline(ui, selection, false, node.getBoundingClientRect());
			} else {
				outline(ui, selection);
			}
			return;
		}
		if (
			!gesture.move &&
			Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) <
				5
		) {
			return;
		}
		if (edge === "range") {
			const x = Math.min(start.clientX, event.clientX),
				y = Math.min(start.clientY, event.clientY);
			const right = Math.max(start.clientX, event.clientX),
				bottom = Math.max(start.clientY, event.clientY);
			select(range(host, x, y, right, bottom));
			outline(ui, selection, false, {
				x,
				y,
				width: right - x,
				height: bottom - y,
			});
			return;
		}
		if (!selection.length) {
			return;
		}
		layer.classList.add("drag");
		gesture.move ??= drag({
			items: [...selection],
			start,
			edge,
			view,
			host,
			motion,
		}).move;
		const preview = gesture.move(event, event.type === "pointerup");
		gesture.result = preview.result;
		outline(ui, selection, false, preview.target);
		ui.say(preview.label);
	}

	layer.onpointermove = (event) => {
		if (gesture.frame) {
			cancelAnimationFrame(gesture.frame);
		}
		gesture.frame = requestAnimationFrame(() => update(event));
	};
	function end(cancel: boolean) {
		if (gesture.frame) {
			cancelAnimationFrame(gesture.frame);
		}
		const { start, result } = gesture;
		if (!start) {
			return false;
		}
		Object.assign(gesture, {
			start: undefined,
			move: undefined,
			result: undefined,
			edge: undefined,
		});
		if (layer.hasPointerCapture(start.pointerId)) {
			layer.releasePointerCapture(start.pointerId);
		}
		layer.classList.remove("drag");
		hover.x = -100;
		if (!cancel && result) {
			commit(result);
		}
		outline(ui, selection);
		return true;
	}
	layer.onpointerup = (event) => {
		if (event.pointerId !== gesture.start?.pointerId) {
			return;
		}
		update(event);
		end(false);
	};
	return {
		end,
		get busy() {
			return Boolean(gesture.start);
		},
	};
}
