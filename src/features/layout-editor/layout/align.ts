import type { Layout } from "./canvas";
import type { Box } from "./geometry";
import { place } from "./place";

// flex や grid は幅の変更で隣の要素も動かす。確定前に一度だけ配置を測り直す。
export function align<ElementType extends { getBoundingClientRect(): Box }>(
	view: {
		layout: Layout<ElementType>;
		apply: (next: Layout<ElementType>) => void;
	},
	layout: Layout<ElementType>,
	targets: Map<ElementType, Box>,
	preview = false,
) {
	const previous = view.layout;
	view.apply(layout);
	const adjusted = new Map(layout);
	for (const [node, destination] of targets) {
		const actual = node.getBoundingClientRect();
		adjusted.set(
			node,
			place(layout, node, actual, {
				...destination,
				width: actual.width,
				height: actual.height,
			}),
		);
	}
	if (!preview) {
		view.apply(previous);
	}

	return adjusted;
}
