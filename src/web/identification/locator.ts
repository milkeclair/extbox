import { ancestors } from "@web/traversal/ancestors";
import { attributes } from "./attributes";
import { childHints } from "./childHints";
import { containers } from "./containers";
import { context } from "./context";
import { markers } from "./markers";
import { stable } from "./stable";

const maxDepth = 9;
const selectorLimit = 1024;
const candidateLimit = 3;
const regions = "main,nav,aside,header,footer,section,ul,ol,table,tbody";
const token = /^[a-zA-Z][a-zA-Z0-9_-]{0,55}$/;

function id(node: HTMLElement) {
	if (token.test(node.id) && stable(node.id)) {
		return `${node.localName}#${node.id}`;
	}
}

function segment(node: HTMLElement) {
	const tag = node.localName;
	const anchor = id(node);

	if (anchor) {
		return anchor;
	}

	const attr = attributes(node).next().value;

	if (attr) {
		return tag + attr;
	}

	const role = node.getAttribute("role");

	if (role && token.test(role)) {
		return `${tag}[role="${role}"]`;
	}

	const name = [...node.classList].find(
		(value) => token.test(value) && stable(value) && !/[0-9]{3}/.test(value),
	);

	return name ? `${tag}.${name}` : tag;
}

function unique(node: HTMLElement, selector: string) {
	if (selector.length > selectorLimit) {
		return false;
	}

	const matches = document.querySelectorAll(selector);

	return matches.length === 1 && matches[0] === node;
}

function path(node: HTMLElement, leaf: string) {
	const parts = [leaf];

	for (const parent of ancestors(node.parentElement ?? undefined)) {
		if (parts.length === maxDepth) {
			break;
		}

		parts.unshift(segment(parent));
		const selector = parts.join(" > ");

		if (unique(node, selector)) {
			return selector;
		}

		for (const marker of markers(parent)) {
			const scoped = `${parts[0]}${marker} > ${parts.slice(1).join(" > ")}`;

			if (unique(node, scoped)) {
				return scoped;
			}
		}
	}
}

function locate(node: HTMLElement, leaf: string) {
	if (!leaf.includes(":has(") && unique(node, leaf)) {
		return leaf;
	}

	for (const selector of context(node, leaf)) {
		if (unique(node, selector)) {
			return selector;
		}
	}

	return unique(node, leaf) ? leaf : path(node, leaf);
}

function candidates(node: HTMLElement, hints: Iterable<string>) {
	const selectors = new Set<string>();

	for (const leaf of hints) {
		const match = locate(node, leaf);

		if (match && [...selectors, match].join(",").length <= selectorLimit) {
			selectors.add(match);
		}

		if (selectors.size === candidateLimit) {
			break;
		}
	}

	// セレクターリストの一致は同じ要素なら1件、候補が食い違えば複数件になる。
	return [...selectors].join(",");
}

function container(node: HTMLElement) {
	if (
		!node.childElementCount ||
		!containers.has(node.localName) ||
		node.matches("[aria-label],[title],[role]")
	) {
		return;
	}

	for (const selector of context(node)) {
		if (unique(node, selector)) {
			return selector;
		}
	}
}

function structural(node: HTMLElement) {
	const leaf = segment(node);

	if (unique(node, leaf)) {
		return leaf;
	}

	const selector = path(node, leaf);

	if (selector) {
		return selector;
	}

	for (const child of node.children) {
		if (
			child instanceof HTMLElement &&
			child.matches("[role], [data-testid], main, section, nav, ul, ol, table")
		) {
			const nested = `${leaf}:has(> ${segment(child)})`;

			if (unique(node, nested)) {
				return nested;
			}
		}
	}
}

export function locator(node: HTMLElement) {
	if (!node.isConnected) {
		return;
	}

	const anchor = id(node);

	if (anchor && unique(node, anchor)) {
		return anchor;
	}

	const direct = Array.from(
		attributes(node),
		(marker) => node.localName + marker,
	);
	const role = node.getAttribute("role");

	const semantic =
		role && token.test(role) ? [`${node.localName}[role="${role}"]`] : [];

	if (
		!semantic.length &&
		node.matches(regions) &&
		unique(node, node.localName)
	) {
		semantic.push(node.localName);
	}

	return (
		candidates(node, direct) ||
		candidates(node, semantic) ||
		container(node) ||
		candidates(node, childHints(node, attributes)) ||
		candidates(
			node,
			Array.from(markers(node), (marker) => node.localName + marker),
		) ||
		candidates(node, childHints(node, markers)) ||
		structural(node)
	);
}
