import type { Layout } from "./canvas";
import type { Box } from "./geometry";
import { place } from "./place";

interface AlignOptions<ElementType extends { getBoundingClientRect(): Box }> {
	view: {
		layout: Layout<ElementType>;
		apply: (next: Layout<ElementType>) => void;
	};
	layout: Layout<ElementType>;
	targets: Map<ElementType, Box>;
	isPreview?: boolean;
}

// flex や grid は幅の変更で隣の要素も動かす。確定前に一度だけ配置を測り直す。
export function align<ElementType extends { getBoundingClientRect(): Box }>({
	view,
	layout,
	targets,
	isPreview = false,
}: AlignOptions<ElementType>) {
	const previous = view.layout;
	view.apply(layout);
	const adjusted = new Map(layout);

	for (const [node, destination] of targets) {
		const actual = node.getBoundingClientRect();
		adjusted.set(
			node,
			place({
				layout,
				node,
				from: actual,
				to: {
					...destination,
					width: actual.width,
					height: actual.height,
				},
			}),
		);
	}

	if (!isPreview) {
		view.apply(previous);
	}

	return adjusted;
}
