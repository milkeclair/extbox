import type { Layout, Patch } from "../render/canvas";
import { remap } from "./remap";

export function reindex<T>(layout: Layout<T>, result: Map<T, Patch>) {
	// 分割は Map の順番で要素を参照するため、要素の削除分だけ番号を詰める。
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
