import { containerPath } from "./containerPath";

const selectorLimit = 1024;

export function resolve(selector: string, canUseContainer = false) {
	if (
		typeof selector !== "string" ||
		!selector ||
		selector.length > selectorLimit
	) {
		throw Error("要素の識別情報が不正です");
	}

	const exact = document.querySelectorAll(selector);
	const path = canUseContainer && !exact.length && containerPath(selector);
	const nodes = path ? document.querySelectorAll(path) : exact;

	if (nodes.length !== 1) {
		return;
	}

	const el = nodes[0];

	if (
		el instanceof HTMLElement &&
		document.body.contains(el) &&
		el !== document.body
	) {
		return el;
	}

	throw Error("対象の要素を一つに特定できません");
}
