import { matchShape } from "./matchShape";
import { type Shape, shape } from "./shape";

export interface Address {
	selector: string;
	shape?: Shape;
}

export function address(node: HTMLElement, selector: string): Address {
	const structure = node.parentElement && selector.includes(">") && shape(node);

	if (structure && matchShape(structure) === node) {
		return { selector, shape: structure };
	}

	return { selector };
}
