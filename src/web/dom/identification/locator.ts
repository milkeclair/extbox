import { ancestors } from "@web/dom/traversal/ancestors";

const maxDepth = 9;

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

function uniquePath(node: HTMLElement, suffix = "") {
	const parts: string[] = [];

	for (const ancestor of ancestors(node)) {
		if (parts.length === maxDepth) {
			break;
		}

		parts.unshift(segment(ancestor));
		const selector = parts.join(" > ") + suffix;
		const matches = document.querySelectorAll(selector);

		if (matches.length === 1 && matches[0] === node) {
			return selector;
		}
	}
}

export function locator(node: HTMLElement) {
	if (!node.isConnected) {
		return;
	}

	const path = uniquePath(node);

	if (path) {
		return path;
	}

	// 同じ構造の兄弟は表示順が変わるため、直下の領域を目印にする。
	for (const child of node.children) {
		if (
			!(child instanceof HTMLElement) ||
			!child.matches("[role], [data-testid], main, section, nav, ul, ol, table")
		) {
			continue;
		}

		const selector = uniquePath(node, `:has(> ${segment(child)})`);

		if (selector) {
			return selector;
		}
	}

	return undefined;
}
