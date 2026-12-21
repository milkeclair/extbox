import type { Layout } from "../canvas";
import { remap } from "../compute/flow/remap";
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

	// 分割は Map の順番で要素を参照するため、個別サイズの削除分だけ番号を詰める。
	if (result.size !== layout.size) {
		const indices = [...layout.keys()].flatMap((node, index) =>
			result.has(node) ? [index] : [],
		);

		for (const [node, change] of result) {
			if (change.flow !== undefined) {
				result.set(node, { ...change, flow: remap(change.flow, indices) });
			}
		}
	}

	return result;
}
