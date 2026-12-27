import { matchShape } from "../structure/matchShape";
import type { Shape } from "../structure/shape";

export function peers(
	root: HTMLElement,
	{ selector, structure }: { selector: string; structure?: Shape },
) {
	if (!structure) {
		return [...root.querySelectorAll<HTMLElement>(selector)].filter(
			(node) => node instanceof HTMLElement,
		);
	}

	const rows = root.querySelectorAll(structure.root);
	const media = selector.endsWith(":has(img,video)");

	return [...rows].flatMap((row) => {
		const node = matchShape(structure, row);

		return node instanceof HTMLElement &&
			(!media || node.querySelector("img,video"))
			? [node]
			: [];
	});
}
