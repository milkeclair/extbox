import { ancestors } from "@web/traversal/ancestors";
import { markers } from "./markers";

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

function unique(node: HTMLElement, selector: string) {
	if (selector.length > selectorLimit) {
		return false;
	}

	const matches = document.querySelectorAll(selector);

	return matches.length === 1 && matches[0] === node;
}

function uniquePath(node: HTMLElement, suffix = "") {
	const parts: string[] = [];

	for (const ancestor of ancestors(node)) {
		if (parts.length === maxDepth) {
			break;
		}

		parts.unshift(segment(ancestor));
		const selector = parts.join(" > ") + suffix;

		if (unique(node, selector)) {
			return selector;
		}

		if (ancestor === node) {
			continue;
		}

		for (const marker of markers(ancestor)) {
			const scoped = `${parts[0]}${marker} > ${parts.slice(1).join(" > ")}${suffix}`;

			if (unique(node, scoped)) {
				return scoped;
			}
		}
	}
}

function labeledPath(node: HTMLElement) {
	for (const marker of markers(node)) {
		const selector = uniquePath(node, marker);

		if (selector) {
			return selector;
		}
	}

	// 大きな一覧で子孫の数だけページ全体を検索しないようにする。
	const markerLimit = 12;
	const children = node.querySelectorAll(
		"a[href], [aria-label], [title], [data-testid]",
	);

	for (const child of Array.from(children).slice(0, markerLimit)) {
		if (!(child instanceof HTMLElement)) {
			continue;
		}

		const hints = [...markers(child)].map((marker) => child.localName + marker);

		if (child.hasAttribute("data-testid")) {
			hints.push(segment(child));
		}

		for (const hint of hints) {
			const selector = uniquePath(node, `:has(${hint})`);

			if (selector) {
				return selector;
			}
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

	return labeledPath(node);
}
