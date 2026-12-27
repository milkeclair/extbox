import { ancestors } from "@web/traversal/ancestors";
import { attributes } from "./attributes";
import { labelFrame } from "./labelFrame";
import { stable } from "./stable";

const token = /^[a-zA-Z][a-zA-Z0-9_-]{0,55}$/;
const regions = "nav,header,footer,main,aside,section,article,ul,ol,table,form";
const depth = 9;

function* anchors(parent: HTMLElement) {
	const tag = parent.localName;

	if (token.test(parent.id) && stable(parent.id)) {
		yield `${tag}#${parent.id}`;
	}

	for (const marker of attributes(parent)) {
		yield tag + marker;
	}

	const role = parent.getAttribute("role");
	const region = role && token.test(role) ? `${tag}[role="${role}"]` : tag;

	if (region !== tag || parent.matches(regions)) {
		const label = parent.getAttribute("aria-label");
		const frame = label && labelFrame(label);

		if (frame) {
			yield region + frame;
		}

		yield region;
	}
}

function* adjacent(node: HTMLElement, target: string) {
	const previous = node.previousElementSibling;

	if (!(previous instanceof HTMLElement)) {
		return;
	}

	for (const sibling of anchors(previous)) {
		if (sibling.includes("[") || sibling.includes("#")) {
			yield `${sibling} + ${target}`;
		}
	}
}

function* scoped(
	parent: HTMLElement,
	{ path, leaf, child }: { path: string[]; leaf?: string; child?: string },
) {
	for (const anchor of anchors(parent)) {
		// 内容が入れ替わる領域では、親を識別できる場合にだけ位置を使う。
		if (!leaf && !anchor.includes("#") && !anchor.includes("[")) {
			continue;
		}

		yield leaf && !child
			? `${anchor} ${leaf}`
			: `${anchor} > ${path.join(" > ")}`;
	}
}

export function* context(node: HTMLElement, leaf?: string) {
	const child = leaf?.match(/:has\(> (?:[a-z0-9-]+ > )*([^>]+)\)$/)?.[1];
	const target = child
		? `${node.localName}:has(${child})`
		: (leaf ?? node.localName);

	if (leaf && !child && !leaf.includes("[")) {
		return;
	}

	const path = [target];

	for (const parent of ancestors(node.parentElement ?? undefined)) {
		if (path.length >= depth) {
			break;
		}

		yield* scoped(parent, { path, leaf, child });

		if (child && parent === node.parentElement) {
			yield* adjacent(node, target);
		}

		path.unshift(parent.localName);
	}
}
