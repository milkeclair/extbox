import { scroll } from "../input/wheel/scroll";
import type { Surface } from "../ui/surface";
import type { Layout } from "./arrangement/canvas";
import { flowMembers } from "./arrangement/members";
import { detect } from "./selection/detect";
import { trackMembers } from "./selection/track/members";
import { trackMode } from "./selection/track/mode";

const visibleLevels = 4;

interface Controls {
	busy: () => boolean;
	layout: () => Layout;
	select: (items: HTMLElement[]) => void;
}

export function hoverSelection(
	ui: Pick<Surface, "host" | "overlay" | "say">,
	controls: Controls,
) {
	const { host } = ui;
	const hover: ReturnType<typeof detect> & {
		chosen?: HTMLElement;
		axis?: string;
	} = {
		path: [],
		index: 0,
	};
	function pick(x: number, y: number) {
		const axis = trackMode(host);
		const hit = detect({ x, y, host });
		const index = hover.chosen ? hit.path.indexOf(hover.chosen) : -1;
		Object.assign(hover, hit);

		if (index >= 0 && hover.axis === axis) {
			hover.index = index;
		} else {
			hover.chosen = undefined;
			const members = flowMembers(controls.layout());
			const managed = hit.path.findIndex((node) => members.includes(node));

			if (!axis && managed >= 0 && managed <= hit.index) {
				hover.index = managed;
			}
		}

		return hover.path[hover.index];
	}

	ui.overlay.layer.onwheel = (event) => {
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
		hover.axis = trackMode(host);
		controls.select(trackMembers(host, node));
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
