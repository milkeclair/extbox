import { locator } from "../identification/locator";
import { shape } from "../structure/shape";
import { ancestors } from "../traversal/ancestors";
import { peers } from "./peers";

const itemSelector = "article, li, [role=article], [role=listitem], tr";
const listSelector =
	"main, [role=main], [role=feed], [role=list], ul, ol, tbody, section";

function segment(node: HTMLElement) {
	const tag = node.localName;

	for (const key of ["data-testid", "role"]) {
		const value = node.getAttribute(key);

		if (value && /^[a-zA-Z][a-zA-Z_-]*$/.test(value)) {
			return `${tag}[${key}="${value}"]`;
		}
	}

	const token = [...node.classList].find((name) =>
		/^[a-zA-Z][a-zA-Z_-]*$/.test(name),
	);

	return token ? `${tag}.${token}` : tag;
}

function scopeFor(item: HTMLElement) {
	for (const root of ancestors(item.parentElement ?? undefined)) {
		if (root.matches(listSelector) && locator(root)) {
			return root;
		}
	}
}

function repeated(node: HTMLElement) {
	for (const item of ancestors(node)) {
		const root = item.parentElement;

		if (
			root &&
			root !== document.body &&
			root.querySelectorAll(`:scope > ${segment(item)}`).length > 1 &&
			locator(root)
		) {
			return { root, item };
		}
	}
}

export function findSimilar(node: HTMLElement) {
	const item = node.closest(itemSelector);
	const root = item instanceof HTMLElement && scopeFor(item);
	const group =
		root && item instanceof HTMLElement ? { root, item } : repeated(node);

	if (!group) {
		return;
	}

	const parts: string[] = [];

	for (const ancestor of ancestors(node)) {
		parts.unshift(segment(ancestor));

		if (ancestor === group.item) {
			break;
		}
	}

	const prefix = root ? "" : ":scope > ";
	const media = node.querySelector("img,video") ? ":has(img,video)" : "";
	const selector = prefix + parts.join(" > ") + media;
	const structure =
		node !== group.item
			? shape(node, { element: group.item, selector: prefix + parts[0] })
			: undefined;
	const matches = peers(group.root, { selector, structure });

	if (matches.length < 2 || ![...matches].includes(node)) {
		return;
	}

	return { root: group.root, selector, structure };
}
