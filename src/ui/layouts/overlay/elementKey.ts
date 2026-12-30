const keys = new WeakMap<Element, number>();
const sequence = { next: 0 };

export function elementKey(element: Element) {
	const key = keys.get(element);

	if (key !== undefined) {
		return key;
	}

	const next = sequence.next++;
	keys.set(element, next);

	return next;
}
