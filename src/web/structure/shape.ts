import { ancestors } from "@web/traversal/ancestors";
import { evidence } from "./evidence";
import { marker } from "./marker";
import { part } from "./part";
import { wrapper } from "./wrapper";

export interface Shape {
	root: string;
	path: string[];
	children?: string[];
	before?: string;
	after?: string;
}

const maxDepth = 9;

function neighbors(edge: Element) {
	const previous = edge.previousElementSibling;
	const next = edge.nextElementSibling;

	return {
		before: previous ? marker(previous) : undefined,
		after: next ? marker(next) : undefined,
	};
}

interface Row {
	element: Element;
	selector: string;
}

function anchor(parent: Element, row?: Row) {
	if (row) {
		return parent === row.element ? row.selector : undefined;
	}

	const name = marker(parent);

	if (name && document.querySelectorAll(name).length === 1) {
		return name;
	}
}

function describe(node: Element, edge: Element) {
	const children = evidence(node);

	return {
		children: children.length ? children : undefined,
		...neighbors(edge),
	};
}

export function shape(node: HTMLElement, row?: Row) {
	if (!node.parentElement) {
		return;
	}

	const path = [part(node)];
	const edge = { node };

	for (const parent of ancestors(node.parentElement)) {
		const root = anchor(parent, row);

		if (root) {
			return { root, path, ...describe(node, edge.node) };
		}

		if (!wrapper(parent)) {
			path.unshift(part(parent));
		} else if (parent.firstElementChild === edge.node) {
			edge.node = parent;
		}

		if (path.length > maxDepth) {
			return;
		}
	}

	if (!row && document.body?.contains(node)) {
		return { root: "body", path, ...describe(node, edge.node) };
	}
}
