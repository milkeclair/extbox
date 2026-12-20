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
	parentOf?: Map<ElementType, ElementType>;
}

// flex や grid は幅の変更で隣の要素も動かす。確定前に一度だけ配置を測り直す。
export function align<ElementType extends { getBoundingClientRect(): Box }>({
	view,
	layout,
	targets,
	parentOf,
}: AlignOptions<ElementType>) {
	const previous = view.layout;
	view.apply(layout);
	const adjusted = new Map(layout);

	for (const [node, destination] of targets) {
		const actual = node.getBoundingClientRect();
		const parent = parentOf?.get(node);
		const container = parent && targets.get(parent);
		const bounds = parent?.getBoundingClientRect();

		const dx = container && bounds ? container.x - bounds.x : 0;
		const dy = container && bounds ? container.y - bounds.y : 0;

		adjusted.set(
			node,
			place({
				layout,
				node,
				from: actual,
				to: {
					x: destination.x - dx,
					y: destination.y - dy,
					width: actual.width,
					height: actual.height,
				},
			}),
		);
	}

	view.apply(previous);

	return adjusted;
}
