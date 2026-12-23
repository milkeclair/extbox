import type { Scope } from "../editor/ui/mode";
import { destinations } from "./destinations";
import { nearby } from "./nearby";
import { flowMembers } from "./regions/members";
import type { Layout } from "./render/canvas";
import { detect } from "./selection/detect";
import { measureTrack } from "./selection/track/measure";
import { trackMembers } from "./selection/track/members";

const visibleLevels = 4;
type Hover = ReturnType<typeof detect> & {
	chosen?: HTMLElement;
	axis?: string;
};

function pathLabel({ path, index }: ReturnType<typeof detect>) {
	return path
		.slice(index, index + visibleLevels)
		.reverse()
		.map((el) => el.localName + (el.id ? `#${el.id}` : ""))
		.join(" › ");
}

export function hoverSelection(host: Scope, layout: () => Layout) {
	const zones = destinations();
	const hover: Hover = { path: [], index: 0 };
	function pick(x: number, y: number) {
		const axis = host.mode;
		const hit = detect({ x, y, host });
		const index = hover.chosen ? hit.path.indexOf(hover.chosen) : -1;
		Object.assign(hover, hit);

		if (index >= 0 && hover.axis === axis) {
			hover.index = index;
		} else {
			hover.chosen = undefined;

			if (!axis) {
				hover.index = managedIndex(hit, layout());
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
		hover.axis = host.mode;

		return {
			items: trackMembers(host, node),
			label: pathLabel(hover),
		};
	}

	return {
		guides: {
			list: (items: HTMLElement[]) =>
				zones.list(host.free ? [] : nearby({ host, items, initial: layout() })),
			resolve: zones.resolve,
		},
		highlight: (
			items: HTMLElement[],
			event: Pick<PointerEvent, "clientX" | "clientY">,
		) => highlight({ host, items, node: pick(event.clientX, event.clientY) }),
		pick,
		step,
		clear() {
			zones.clear();
			hover.chosen = undefined;
		},
	};
}

function highlight({
	host,
	items,
	node,
}: {
	host: Scope;
	items: HTMLElement[];
	node?: HTMLElement;
}) {
	if (!items.length) {
		return { items: node ? trackMembers(host, node) : [], isHovered: true };
	}

	if (
		!node ||
		items.some((item) => item.contains(node) || node.contains(item))
	) {
		return { items };
	}

	return { items, target: measureTrack(trackMembers(host, node)).box };
}

function managedIndex(hit: ReturnType<typeof detect>, layout: Layout) {
	const members = flowMembers(layout);
	const managed = hit.path.findIndex((node) => members.includes(node));

	if (
		managed >= 0 &&
		managed <= hit.index &&
		hit.index - managed < visibleLevels
	) {
		return managed;
	}

	return hit.index;
}
