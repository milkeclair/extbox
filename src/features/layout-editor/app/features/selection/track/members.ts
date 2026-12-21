import { trackGroups } from "./groups";
import { trackMode } from "./mode";

export function trackMembers(host: HTMLElement, node: HTMLElement) {
	const axis = trackMode(host);

	if (!axis || !node.parentElement) {
		return [node];
	}

	return (
		trackGroups(node.parentElement, axis).find((line) =>
			line.items.includes(node),
		)?.items ?? [node]
	);
}
