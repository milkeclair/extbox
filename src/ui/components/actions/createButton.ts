interface ButtonOptions {
	label: string;
	action: () => void;
}

export function createButton({ label, action }: ButtonOptions) {
	const control = document.createElement("button");
	control.type = "button";
	control.textContent = label;
	control.onclick = action;

	return control;
}
