import type { Scope } from "../../editor/ui/mode";
import { trackMembers } from "./track/members";

interface Choice {
	event: Pick<
		PointerEvent,
		"clientX" | "clientY" | "metaKey" | "ctrlKey" | "shiftKey"
	>;
	selection: HTMLElement[];
	layout: ReadonlyMap<HTMLElement, { group?: string; hidden?: boolean }>;
	node?: HTMLElement;
	host: Scope;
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

	if (!item && host.mode && !event.ctrlKey && !event.metaKey) {
		return { items: [], toggle: true };
	}

	if (event.ctrlKey || event.metaKey || !item) {
		return { range: true };
	}

	const group = layout.get(item)?.group;
	const members =
		!host.mode && group
			? [...layout.keys()].filter(
					(member) =>
						member.isConnected &&
						!layout.get(member)?.hidden &&
						layout.get(member)?.group === group,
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
