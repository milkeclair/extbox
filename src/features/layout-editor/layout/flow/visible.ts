export function visible(parent: HTMLElement) {
	return [...parent.children].filter((child): child is HTMLElement => {
		if (!(child instanceof HTMLElement)) {
			return false;
		}

		const box = child.getBoundingClientRect();

		return (
			box.width > 1 &&
			box.height > 1 &&
			!/absolute|fixed/.test(getComputedStyle(child).position)
		);
	});
}
