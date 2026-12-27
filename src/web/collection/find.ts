import { ancestors } from "../traversal/ancestors";

const unit = "article,li,[role=article],[role=listitem],[role=row]";
const skip = "main,nav,aside,header,footer,script,style,template,table,tr,td";
const token = /^[a-zA-Z][\w-]{0,55}$/;

function selector(item: HTMLElement) {
	const tag = item.localName;

	for (const key of ["data-testid", "role"]) {
		const value = item.getAttribute(key);

		if (value && token.test(value)) {
			return `${tag}[${key}="${value}"]`;
		}
	}

	if (tag === "div") {
		const name = [...item.classList].find((text) => token.test(text));

		if (name) {
			return `div.${name}`;
		}
	}

	return tag;
}

function group(item: HTMLElement) {
	const root = item.parentElement;

	if (!root || root === document.body || item.matches(skip)) {
		return;
	}

	const base = selector(item);
	const siblings = [...root.children].filter((node) => node.matches(base));
	const articles = item.matches(unit) ? undefined : item.querySelector(unit);
	const marker = articles && `:has(${articles.localName})`;
	const matching = marker && siblings.filter((node) => node.matches(marker));

	if (matching && matching.length > 1) {
		return { root, selector: base + marker };
	}

	if (siblings.length > 1) {
		return { root, selector: base };
	}
}

export function findCollection(node: HTMLElement) {
	const item = node.closest(unit);
	const start = item instanceof HTMLElement ? item : node;

	for (const parent of ancestors(start)) {
		const result = group(parent);

		if (result) {
			return result;
		}
	}
}
