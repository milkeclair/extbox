import type { Scope } from "../../../editor/ui/mode";
import { trackGroups } from "./groups";

export function trackMembers(host: Scope, node: HTMLElement) {
	const axis = host.mode;

	if (!axis || !node.parentElement) {
		return [node];
	}

	return (
		trackGroups(node.parentElement, axis).find((line) =>
			line.items.includes(node),
		)?.items ?? [node]
	);
}
