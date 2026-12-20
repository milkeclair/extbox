import { ancestors } from "./ancestors";

const maxDepth = 9;
const selectorLimit = 1024;

const stable = /^[a-zA-Z][a-zA-Z0-9_-]{0,55}$/;
function segment(node: HTMLElement) {
	const tag = node.localName;

	if (stable.test(node.id) && !/[0-9]{5}/.test(node.id)) {
		return `${tag}#${node.id}`;
	}

	for (const key of ["data-testid", "role", "aria-label"]) {
		const value = node.getAttribute(key);

		if (value && stable.test(value) && !/[0-9]{5}/.test(value)) {
			return `${tag}[${key}="${value}"]`;
		}
	}

	const token = [...node.classList].find(
		(name) => stable.test(name) && !/[0-9]{3}/.test(name),
	);

	return token ? `${tag}.${token}` : tag;
}

function create(node: HTMLElement) {
	const parts: string[] = [];

	for (const ancestor of ancestors(node)) {
		if (parts.length === maxDepth) {
			break;
		}

		parts.unshift(segment(ancestor));
		const selector = parts.join(" > ");

		if (document.querySelectorAll(selector).length === 1) {
			return selector;
		}
	}

	throw Error("識別できない領域があります。親のブロックを選び直してください");
}

function resolve(selector: string) {
	if (!selector || selector.length > selectorLimit) {
		return;
	}

	const nodes = document.querySelectorAll(selector);
	const el = nodes[0];

	if (
		nodes.length === 1 &&
		el instanceof HTMLElement &&
		document.body.contains(el) &&
		el !== document.body
	) {
		return el;
	}
}
export const locator = { create, resolve };
