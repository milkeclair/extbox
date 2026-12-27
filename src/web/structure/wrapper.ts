import { boundary } from "./boundary";

const interactive =
	"button,input,select,textarea,a[href],[contenteditable],[tabindex],[onclick]";
const names = "div,span";

export function wrapper(node: Element) {
	if (
		!node.matches(names) ||
		node.childElementCount !== 1 ||
		node.matches(interactive) ||
		node.matches("[id],[role],[aria-label],[aria-labelledby],[title]")
	) {
		return false;
	}

	if (
		[...node.attributes].some(({ name }) => name.startsWith("data-")) ||
		[...node.childNodes].some(
			(child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
		)
	) {
		return false;
	}

	return !boundary(node);
}
