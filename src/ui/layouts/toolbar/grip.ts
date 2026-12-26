import { toolIcon } from "@ui/components/actions/iconButton";
import { gripIcon } from "@ui/components/icons/grip";
import { bindPointer } from "@ui/interactions/pointer/bind";

interface Controls {
	toolbar: HTMLElement;
	panel: HTMLElement;
	status: HTMLElement;
}

type Point = Pick<DOMRect, "x" | "y">;
const margin = 8;
const step = 16;

function place(controls: Controls, point?: Point) {
	const { toolbar, panel, status } = controls;
	const rect = toolbar.getBoundingClientRect();
	const { width, height } = rect;
	const position = point ?? rect;

	const left = Math.max(
		margin,
		Math.min(position.x, innerWidth - width - margin),
	);
	const top = Math.max(
		margin,
		Math.min(position.y, innerHeight - height - margin),
	);

	if (point || toolbar.style.left) {
		Object.assign(toolbar.style, {
			left: `${left}px`,
			top: `${top}px`,
			transform: "none",
		});
	}

	const below = innerHeight - top - height;
	const gap = Math.min(top, below) + height + margin;
	const edge =
		top > below
			? { bottom: `${gap}px`, top: "auto" }
			: { top: `${gap}px`, bottom: "auto" };
	Object.assign(panel.style, edge, {
		maxHeight: `${Math.max(top, below) - 2 * margin}px`,
	});

	if (toolbar.style.left) {
		Object.assign(status.style, edge);
	}
}

function bindDrag(grip: HTMLButtonElement, controls: Controls) {
	const drag: { origin?: Point; offset?: Point } = {};

	return bindPointer(grip, {
		start(event) {
			const origin = controls.toolbar.getBoundingClientRect();
			drag.origin = origin;
			drag.offset = {
				x: event.clientX - origin.x,
				y: event.clientY - origin.y,
			};

			return true;
		},
		move(event) {
			if (drag.offset) {
				place(controls, {
					x: event.clientX - drag.offset.x,
					y: event.clientY - drag.offset.y,
				});
			}
		},
		finish(mode) {
			if (mode === "cancel" && drag.origin) {
				place(controls, drag.origin);
			}

			drag.offset = undefined;
		},
	});
}

export function attachGrip(controls: Controls, signal: AbortSignal) {
	const { toolbar } = controls;
	const grip = document.createElement("button");
	grip.id = "grip";
	grip.type = "button";
	toolIcon(grip, { label: "編集バーを移動", icon: gripIcon });
	toolbar.prepend(grip);
	const drag = bindDrag(grip, controls);

	grip.onkeydown = (event) => {
		if (event.key === "Escape" && drag.end(true)) {
			event.stopPropagation();

			return;
		}

		const { x, y } = toolbar.getBoundingClientRect();
		const directions: Record<string, Point> = {
			ArrowLeft: { x: x - step, y },
			ArrowRight: { x: x + step, y },
			ArrowUp: { x, y: y - step },
			ArrowDown: { x, y: y + step },
		};
		const target = directions[event.key];

		if (target && !drag.busy) {
			event.preventDefault();
			place(controls, target);
		}
	};

	window.addEventListener("blur", () => drag.end(true), { signal });
	const resize = new ResizeObserver(() => place(controls));
	resize.observe(toolbar);
	window.addEventListener("resize", () => place(controls), { signal });
	signal.addEventListener("abort", () => resize.disconnect());
}
