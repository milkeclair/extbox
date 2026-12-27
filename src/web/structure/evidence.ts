import { marker } from "./marker";
import { wrapper } from "./wrapper";

function inner(node: Element | null): string | undefined {
	if (!node) {
		return;
	}

	if (wrapper(node)) {
		return inner(node.firstElementChild);
	}

	return node.matches("button,a,input,select,textarea,video,img,svg")
		? node.localName
		: marker(node);
}

const limit = 3;

export function evidence(node: Element) {
	const hints = new Set<string>();

	for (const child of node.children) {
		const name = inner(child);

		if (name) {
			hints.add(name);
		}

		if (hints.size === limit) {
			break;
		}
	}

	return [...hints];
}
