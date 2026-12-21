import type { Layout } from "./arrangement/canvas";
import { flowMembers } from "./arrangement/compute/members";
import { detect } from "./selection/detect";
import { trackMembers } from "./selection/track/members";
import { trackMode } from "./selection/track/mode";

const visibleLevels = 4;

export function hoverSelection(host: HTMLElement, layout: () => Layout) {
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
			const members = flowMembers(layout());
			const managed = hit.path.findIndex((node) => members.includes(node));

			if (!axis && managed >= 0 && managed <= hit.index) {
				hover.index = managed;
			}
		}

		return hover.path[hover.index];
	}

	function step(event: Pick<WheelEvent, "clientX" | "clientY" | "deltaY">) {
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

		return {
			items: trackMembers(host, node),
			label: hover.path
				.slice(hover.index, hover.index + visibleLevels)
				.reverse()
				.map((el) => el.localName + (el.id ? `#${el.id}` : ""))
				.join(" › "),
		};
	}

	return {
		pick,
		step,
		clear() {
			hover.chosen = undefined;
		},
	};
}
