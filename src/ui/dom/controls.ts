interface ButtonOptions {
	label: string;
	action: () => void;
}

function button({ label, action }: ButtonOptions) {
	const control = document.createElement("button");
	control.type = "button";
	control.textContent = label;
	control.onclick = action;

	return control;
}

function text(label: string, maxLength: number) {
	const input = document.createElement("input");
	input.ariaLabel = label;
	input.maxLength = maxLength;

	return input;
}

function select(label: string) {
	const control = document.createElement("select");
	control.ariaLabel = label;

	return control;
}

export const controls = { button, text, select };
