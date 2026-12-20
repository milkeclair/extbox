import type { Surface } from "../editor/surface";
import { destination } from "../interaction/drop";
import type { Layout } from "../layout/canvas";
import { detect } from "./detect";
import { scroll } from "./scroll";
import { tracks } from "./tracks";

const visibleLevels = 4;

interface Controls {
	busy: () => boolean;
	layout: () => Layout;
	select: (items: HTMLElement[]) => void;
}

export function hoverSelection(ui: Surface, controls: Controls) {
	const { layer, host } = ui;
	const hover: ReturnType<typeof detect> & {
		chosen?: HTMLElement;
		axis?: string;
	} = {
		path: [],
		index: 0,
	};
	function pick(x: number, y: number) {
		const axis = tracks.mode(host);
		const hit = detect({ x, y, host });
		const index = hover.chosen ? hit.path.indexOf(hover.chosen) : -1;
		Object.assign(hover, hit);

		if (index >= 0 && hover.axis === axis) {
			hover.index = index;
		} else {
			hover.chosen = undefined;
			const members = destination.members(controls.layout());
			const managed = hit.path.findIndex((node) => members.includes(node));

			if (!axis && managed >= 0 && managed <= hit.index) {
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
		hover.axis = tracks.mode(host);
		controls.select(tracks.members(host, node));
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
