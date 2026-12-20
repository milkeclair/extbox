import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import { detect } from "./detect";

const visibleLevels = 4;

export function hoverSelection(ui: Surface, busy: () => boolean) {
	const { layer, host } = ui;
	const hover: ReturnType<typeof detect> & { chosen?: HTMLElement } = {
		path: [],
		index: 0,
	};
	function pick(x: number, y: number) {
		const hit = detect({ x, y, host });
		const index = hover.chosen ? hit.path.indexOf(hover.chosen) : -1;
		Object.assign(hover, hit);

		if (index >= 0) {
			hover.index = index;
		} else {
			hover.chosen = undefined;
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

		hover.chosen = node;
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
			hover.chosen = undefined;
		},
	};
}
