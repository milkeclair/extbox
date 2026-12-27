import { remap } from "../../layout/flow/remap";
import type { Layout } from "../../layout/render/canvas";
import { entrySelectors } from "./selectors";

export function savedEntries<T>(
	layout: Layout<T>,
	identify: (node: T) => string | undefined,
) {
	const nodes = [...layout.keys()];
	const selectors = entrySelectors(layout, identify);

	const indices = selectors.flatMap((selector, index) =>
		selector ? [index] : [],
	);

	return indices.flatMap((index) => {
		const selector = selectors[index];
		const patch = layout.get(nodes[index]);

		if (!selector || !patch) {
			return [];
		}

		const { box, collection, flow, ...rest } = patch;
		const { widths, grid } = collection ?? {};
		const rules = widths?.map(({ selector, width, structure }) => ({
			selector,
			width,
			...(structure && { structure }),
		}));

		return [
			{
				selector,
				patch: {
					...rest,
					...(grid && { grid }),
					...box,
					...(rules && { widths: rules }),
					...(flow !== undefined && { flow: remap(flow, indices) }),
				},
			},
		];
	});
}
