import type { Layout } from "../arrangement/canvas";
import { trackMembers } from "./track/members";
import { trackMode } from "./track/mode";

interface Choice {
	event: PointerEvent;
	selection: HTMLElement[];
	layout: Layout;
	node?: HTMLElement;
	host: HTMLElement;
}

export function choose({ event, selection, layout, node, host }: Choice) {
	const under = selection.find((item) => {
		const box = item.getBoundingClientRect();

		return (
			event.clientX >= box.left &&
			event.clientX < box.right &&
			event.clientY >= box.top &&
			event.clientY < box.bottom
		);
	});

	const item = event.shiftKey ? node : (under ?? node);

	if (!item && trackMode(host) && !event.ctrlKey && !event.metaKey) {
		return { items: [], toggle: true };
	}

	if (event.ctrlKey || event.metaKey || !item) {
		return { range: true };
	}

	const group = layout.get(item)?.group;
	const members =
		!trackMode(host) && group
			? [...layout.keys()].filter(
					(member) => layout.get(member)?.group === group,
				)
			: trackMembers(host, item);

	if (event.shiftKey) {
		const others = selection.filter(
			(selected) =>
				!members.some(
					(member) => member.contains(selected) || selected.contains(member),
				),
		);

		return {
			items: selection.includes(item) ? others : [...others, ...members],
			toggle: true,
		};
	}

	return { items: under && selection.includes(item) ? undefined : members };
}
