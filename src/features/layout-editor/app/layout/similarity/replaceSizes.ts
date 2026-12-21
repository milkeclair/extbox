import type { Layout } from "../canvas";
import { reindex } from "../compute/flow/reindex";
import { flowMembers } from "../compute/members";

export function replaceSizes<T>(
	layout: Layout<T>,
	matches: (node: T) => boolean,
) {
	const result = new Map(layout);
	const members = new Set(flowMembers(layout));

	for (const [node, { box, ...changes }] of layout) {
		if (
			box &&
			(box.width || box.height) &&
			!box.x &&
			!box.y &&
			!box.free &&
			!Object.values(changes).some(Boolean) &&
			!members.has(node) &&
			matches(node)
		) {
			result.delete(node);
		}
	}

	return reindex(layout, result);
}
