import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import { detect } from "./detect";

const hoverSlop = 3;
const visibleLevels = 4;
const resetPosition = -100;

export function hoverSelection(ui: Surface, busy: () => boolean) {
	const { layer, host } = ui;
	const hover: ReturnType<typeof detect> & { x: number; y: number } = {
		path: [],
		index: 0,
		x: -1,
		y: -1,
	};
	function pick(x: number, y: number) {
		if (Math.abs(hover.x - x) + Math.abs(hover.y - y) > hoverSlop) {
			Object.assign(hover, detect({ x, y, host }), { x, y });
		}

		return hover.path[hover.index];
	}

	layer.onwheel = (event) => {
		if (busy()) {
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

		outline({ ui, items: [node], isHovered: true });
		ui.say(
			hover.path
				.slice(hover.index, hover.index + visibleLevels)
				.reverse()
				.map((el) => el.localName + (el.id ? `#${el.id}` : ""))
				.join(" › "),
		);
	};

	return {
		pick,
		clear() {
			hover.x = resetPosition;
		},
	};
}
