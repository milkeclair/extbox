import type { Layer } from "../../layout/layers/list";

export function targets({ nodes, rule }: Layer<HTMLElement>) {
	if (!rule) {
		return nodes;
	}

	return [...nodes[0].querySelectorAll<HTMLElement>(rule.selector)].filter(
		(node) => !rule.excluded?.has(node),
	);
}
