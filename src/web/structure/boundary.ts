import { original } from "./original";

function read(node: Element) {
	const style = getComputedStyle(node);

	if (style.overflowX !== "visible" || style.overflowY !== "visible") {
		return "overflow";
	}

	if (style.position !== "static") {
		return style.position;
	}

	if (!["contents", "block", "inline"].includes(style.display)) {
		return style.display;
	}

	if (
		style.transform !== "none" ||
		style.contain !== "none" ||
		style.containerType !== "normal" ||
		style.float !== "none"
	) {
		return "layout";
	}

	if (
		style.maxWidth !== "none" ||
		style.maxHeight !== "none" ||
		style.padding !== "0px" ||
		style.borderWidth !== "0px"
	) {
		return "box";
	}

	return "";
}

export function boundary(node: Element) {
	return original.get(node) ?? read(node);
}
