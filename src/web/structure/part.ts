import { boundary } from "./boundary";
import { marker } from "./marker";
import { wrapper } from "./wrapper";

export function part(node: Element) {
	const name = marker(node);

	if (name) {
		return name;
	}

	const tag = node.localName;

	if (wrapper(node)) {
		return `${tag}~`;
	}

	const kind = boundary(node);

	return kind ? `${tag}:${kind}` : tag;
}
