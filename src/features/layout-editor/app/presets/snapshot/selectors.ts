import { tileLeaves } from "../../layout/flow/arrange";
import type { Layout } from "../../layout/render/canvas";

export function entrySelectors<T>(
	layout: Layout<T>,
	identify: (node: T) => string | undefined,
) {
	const nodes = [...layout.keys()];
	const selectors = nodes.map(identify);

	// 連動する分割は一部だけ復元すると別の要素に配置が移る。
	for (const [index, patch] of [...layout.values()].entries()) {
		if (patch.flow === undefined) {
			continue;
		}

		const members = [index, ...tileLeaves(patch.flow)];

		if (members.some((member) => !selectors[member])) {
			for (const member of members) {
				selectors[member] = undefined;
			}
		}
	}

	return selectors;
}
