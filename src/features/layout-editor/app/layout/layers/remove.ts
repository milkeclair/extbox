import { reindex } from "../flow/reindex";
import { flowMembers } from "../regions/members";
import type { Layout } from "../render/canvas";
import type { Layer } from "./list";

export function removeLayer<T>(
	layout: Layout<T>,
	{ kind, nodes, rule }: Layer<T>,
) {
	const result = new Map(layout);

	for (const node of nodes) {
		const patch = { ...layout.get(node) };

		if (kind === "widths") {
			const other = patch.widths?.filter((item) => item !== rule);
			patch.widths = other?.length ? other : undefined;
		} else {
			delete patch[kind];
		}

		result.set(node, patch);
	}

	// 分割内の空の項目は、配置を参照するための目印として残す。
	const members = new Set(flowMembers(result));

	for (const [node, patch] of result) {
		if (
			!members.has(node) &&
			!Object.values(patch).some((value) => value !== undefined)
		) {
			result.delete(node);
		}
	}

	return reindex(layout, result);
}
