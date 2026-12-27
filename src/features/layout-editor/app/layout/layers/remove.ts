import { reindex } from "../flow/reindex";
import { flowMembers } from "../regions/members";
import type { Collection, Layout } from "../render/canvas";
import type { Layer } from "./list";

export function removeLayer<T>(
	layout: Layout<T>,
	{ kind, nodes, rule }: Layer<T>,
) {
	const result = new Map(layout);

	for (const node of nodes) {
		const patch = { ...layout.get(node) };

		if (kind === "grid" || kind === "widths") {
			patch.collection = remaining(patch.collection, { kind, rule });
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

function remaining(
	collection: Collection | undefined,
	{ kind, rule }: Pick<Layer<HTMLElement>, "kind" | "rule">,
) {
	const grid = kind === "grid" ? undefined : collection?.grid;
	const widths = collection?.widths?.filter((item) => item !== rule);

	if (grid || widths?.length) {
		return { ...(grid && { grid }), ...(widths?.length && { widths }) };
	}
}
