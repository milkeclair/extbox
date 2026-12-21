import type { Layout } from "../canvas";
import type { WidthRule } from "./apply";

export function changeWidth(
	layout: Layout,
	{ root, rule }: { root: HTMLElement; rule: WidthRule },
) {
	const patch = layout.get(root);
	const other =
		patch?.widths?.filter((item) => item.selector !== rule.selector) ?? [];
	const result = new Map(layout);

	return result.set(root, { ...patch, widths: [...other, rule] });
}
