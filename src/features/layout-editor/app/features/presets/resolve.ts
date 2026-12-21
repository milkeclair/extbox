const selectorLimit = 1024;

export function resolve(selector: string) {
	if (!selector || selector.length > selectorLimit) {
		return;
	}

	const nodes = document.querySelectorAll(selector);
	const el = nodes[0];

	if (
		nodes.length === 1 &&
		el instanceof HTMLElement &&
		document.body.contains(el) &&
		el !== document.body
	) {
		return el;
	}
}
