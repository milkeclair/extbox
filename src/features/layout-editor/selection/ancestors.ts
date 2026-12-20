export function* ancestors(node: Element | undefined): Generator<HTMLElement> {
	if (!node || node === document.body || node === document.documentElement) {
		return;
	}

	if (node instanceof HTMLElement) {
		yield node;
	}

	yield* ancestors(node.parentElement ?? undefined);
}
