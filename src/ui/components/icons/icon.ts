export function createIcon(commands: string) {
	const ns = "http://www.w3.org/2000/svg";
	const icon = document.createElementNS(ns, "svg");
	icon.setAttribute("viewBox", "0 0 24 24");
	icon.setAttribute("aria-hidden", "true");
	const path = document.createElementNS(ns, "path");
	path.setAttribute("d", commands);
	icon.append(path);

	return icon;
}
