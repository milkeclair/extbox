import { evidence } from "./evidence";
import { marker } from "./marker";
import { part } from "./part";
import type { Shape } from "./shape";
import { wrapper } from "./wrapper";

function descend(parent: Element, expected: string) {
	const matches: Element[] = [];

	for (const outer of parent.children) {
		if (expected.endsWith("~")) {
			matches.push(...wrappers(outer, expected));
			continue;
		}

		const node = unwrap(outer);

		if (part(node) === expected) {
			matches.push(node);
		}
	}

	return matches;
}

function wrappers(node: Element, expected: string): Element[] {
	if (!node.firstElementChild || !wrapper(node)) {
		return [];
	}

	return [
		...(part(node) === expected ? [node] : []),
		...wrappers(node.firstElementChild, expected),
	];
}

function unwrap(node: Element): Element {
	return node.firstElementChild && wrapper(node)
		? unwrap(node.firstElementChild)
		: node;
}

function outside(node: Element): Element {
	const parent = node.parentElement;

	return parent && wrapper(parent) ? outside(parent) : node;
}

function supported(node: Element, shape: Shape) {
	const edge = outside(node);
	const before = edge.previousElementSibling;
	const after = edge.nextElementSibling;

	if (
		(before && shape.before && marker(before) === shape.before) ||
		(after && shape.after && marker(after) === shape.after)
	) {
		return true;
	}

	const children = evidence(node);

	return shape.children?.some((name) => children.includes(name));
}

export function matchShape(shape: Shape, row?: Element) {
	const roots = row ? [row] : document.querySelectorAll(shape.root);

	if (roots.length !== 1 || !shape.path.length) {
		return;
	}

	const candidates = shape.path.reduce<Element[]>(
		(parents, part) => parents.flatMap((parent) => descend(parent, part)),
		[roots[0]],
	);
	const matches =
		candidates.length > 1 || shape.children?.length
			? candidates.filter((node) => supported(node, shape))
			: candidates;

	return matches.length === 1 ? matches[0] : undefined;
}
