import { outline } from "../editor/outline";
import type { Surface } from "../editor/surface";
import { destination } from "../interaction/drop";
import type { Layout } from "../layout/canvas";
import { detect } from "./detect";
import { scroll } from "./scroll";

const visibleLevels = 4;

export function hoverSelection(
	ui: Surface,
	controls: { busy: () => boolean; layout: () => Layout },
) {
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
			const members = destination.members(controls.layout());
			const managed = hit.path.findIndex((node) => members.includes(node));

			if (managed >= 0) {
				hover.index = managed;
			}
		}

		return hover.path[hover.index];
	}

	layer.onwheel = (event) => {
		if (event.ctrlKey || event.metaKey) {
			return;
		}

		if (!event.altKey) {
			scroll(event, host);

			return;
		}

		event.preventDefault();

		if (controls.busy()) {
			return;
		}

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
