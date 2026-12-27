import { peers } from "@web/similarity/peers";
import type { Layout } from "../render/canvas";
import type { WidthRule } from "./apply";
import { replaceSizes } from "./replaceSizes";

export function changeWidth(
	layout: Layout,
	{ root, rule }: { root: HTMLElement; rule: WidthRule },
) {
	const other =
		layout
			.get(root)
			?.collection?.widths?.filter((item) => item.selector !== rule.selector) ??
		[];
	const matches = new Set(peers(root, rule));
	const result = replaceSizes(
		layout,
		(node) => matches.has(node) && !rule.excluded?.has(node),
	);

	return result.set(root, {
		...result.get(root),
		collection: { ...result.get(root)?.collection, widths: [...other, rule] },
	});
}
