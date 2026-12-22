const selectorLimit = 1024;

export function resolve(selector: string) {
	if (
		typeof selector !== "string" ||
		!selector ||
		selector.length > selectorLimit
	) {
		throw Error("要素の識別情報が不正です");
	}

	const nodes = document.querySelectorAll(selector);

	if (!nodes.length) {
		return;
	}

	const el = nodes[0];

	if (
		nodes.length === 1 &&
		el instanceof HTMLElement &&
		document.body.contains(el) &&
		el !== document.body
	) {
		return el;
	}

	throw Error("対象の要素を一つに特定できません");
}
