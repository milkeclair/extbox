import { trackMode } from "../../../editor/ui/mode";
import { trackGroups } from "./groups";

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
