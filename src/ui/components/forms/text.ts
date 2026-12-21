export function createText(label: string, maxLength: number) {
	const input = document.createElement("input");
	input.ariaLabel = label;
	input.maxLength = maxLength;

	return input;
}
