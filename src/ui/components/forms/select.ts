export function createSelect(label: string) {
	const control = document.createElement("select");
	control.ariaLabel = label;

	return control;
}
