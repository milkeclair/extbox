import { bindPointer } from "@ui/interactions/pointer/bind";

type Point = Pick<DOMRect, "x" | "y">;

export interface GripPosition {
	initial: Promise<Point | undefined>;
	save: (point: Point) => void;
}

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

interface Options {
	grip: HTMLButtonElement;
	toolbar: HTMLElement;
	position?: GripPosition;
	signal: AbortSignal;
}

function bindDrag({ grip, toolbar }: Options, commit: () => void) {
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
			const { x, y } = toolbar.getBoundingClientRect();

			if (mode === "cancel" && drag.origin) {
				place(toolbar, drag.origin);
			} else if (drag.origin && (x !== drag.origin.x || y !== drag.origin.y)) {
				commit();
			}

			drag.offset = undefined;
		},
	});
}

export function attachGrip(options: Options) {
	const { grip, toolbar, signal, position } = options;
	const preferred: { point?: Point } = {};

	function commit() {
		const { x, y } = toolbar.getBoundingClientRect();
		preferred.point = { x, y };
		position?.save(preferred.point);
	}

	const drag = bindDrag(options, commit);
	const fit = () => place(toolbar, drag.busy ? undefined : preferred.point);

	void position?.initial.then((point) => {
		if (!signal.aborted && !preferred.point && point) {
			preferred.point = point;
			fit();
		}
	});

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
			commit();
		}
	};

	window.addEventListener("blur", () => drag.end(true), { signal });

	window.addEventListener("resize", fit, { signal });

	return fit;
}
