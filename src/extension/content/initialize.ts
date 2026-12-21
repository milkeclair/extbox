export function initialize(id: string, start: (marker: symbol) => void) {
	const marker = Symbol.for(`extbox.${id}`);

	if (!Object.hasOwn(globalThis, marker)) {
		Object.defineProperty(globalThis, marker, {
			value: true,
			configurable: true,
		});
		start(marker);
	}
}
