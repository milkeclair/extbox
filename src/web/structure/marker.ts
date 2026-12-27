import { attributes } from "../identification/attributes";
import { stable } from "../identification/stable";

const token = /^[a-zA-Z][a-zA-Z0-9_-]{0,55}$/;
const regions = "main,aside,header,footer,section,nav,form,article,table,ul,ol";

export function marker(node: Element) {
	const tag = node.localName;

	if (token.test(node.id) && stable(node.id)) {
		return `${tag}#${node.id}`;
	}

	const attr = attributes(node).next().value;

	if (attr) {
		return tag + attr;
	}

	const role = node.getAttribute("role");

	if (role && token.test(role)) {
		return `${tag}[role="${role}"]`;
	}

	return node.matches(regions) ? tag : undefined;
}
