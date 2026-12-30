import { toolIcon } from "@ui/components/actions/toolIcon";
import { gripIcon } from "@ui/components/icons/gripPath";
import { bindPointer } from "@ui/interactions/pointer/bind";

type Point = Pick<DOMRect, "x" | "y">;
const margin = 8;
const step = 16;

function place(toolbar: HTMLElement, point?: Point) {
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
}

function bindDrag(grip: HTMLButtonElement, toolbar: HTMLElement) {
	const drag: { origin?: Point; offset?: Point } = {};

	return bindPointer(grip, {
		start(event) {
			const origin = toolbar.getBoundingClientRect();
			drag.origin = origin;
			drag.offset = {
				x: event.clientX - origin.x,
				y: event.clientY - origin.y,
			};

			return true;
		},
		move(event) {
			if (drag.offset) {
				place(toolbar, {
					x: event.clientX - drag.offset.x,
					y: event.clientY - drag.offset.y,
				});
			}
		},
		finish(mode) {
			if (mode === "cancel" && drag.origin) {
				place(toolbar, drag.origin);
			}

			drag.offset = undefined;
		},
	});
}

export function attachGrip(toolbar: HTMLElement, signal: AbortSignal) {
	const grip = document.createElement("button");
	grip.id = "grip";
	grip.type = "button";
	toolIcon(grip, { label: "編集バーを移動", icon: gripIcon });
	toolbar.prepend(grip);
	const drag = bindDrag(grip, toolbar);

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
			place(toolbar, target);
		}
	};

	window.addEventListener("blur", () => drag.end(true), { signal });
	const fit = () => place(toolbar);
	window.addEventListener("resize", fit, { signal });

	return fit;
}
