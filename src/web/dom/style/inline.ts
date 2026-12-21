export function inline(node: HTMLElement) {
	const saved = new Map<string, [string, string]>();
	const set = (name: string, value: string) => {
		saved.set(name, [
			node.style.getPropertyValue(name),
			node.style.getPropertyPriority(name),
		]);
		node.style.setProperty(name, value, "important");
	};

	function restore() {
		for (const [key, [value, priority]] of [...saved].reverse()) {
			if (value) {
				node.style.setProperty(key, value, priority);
			} else {
				node.style.removeProperty(key);
			}
		}
	}

	return { set, restore };
}
