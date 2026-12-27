import { expect, test } from "bun:test";
import { address } from "./address";
import { match } from "./match";

function fixture() {
	const tree = new Map<string, HTMLElement[]>();
	const globals: Record<string, unknown> = {
		document: {
			body: { contains: () => true },
			querySelectorAll: (key: string) => tree.get(key) ?? [],
		},
		location: new URL("https://example.com/page"),
		getComputedStyle: (node: HTMLElement) => node.style,
	};
	globals.HTMLElement = Object;

	const originals = Object.keys(globals).map((key) => ({
		key,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, key),
	}));

	for (const [key, value] of Object.entries(globals)) {
		Object.defineProperty(globalThis, key, { configurable: true, value });
	}

	return {
		tree,
		[Symbol.dispose]() {
			for (const { key, descriptor } of originals) {
				if (descriptor) {
					Object.defineProperty(globalThis, key, descriptor);
				} else {
					Reflect.deleteProperty(globalThis, key);
				}
			}
		},
	};
}

const style = {
	position: "static",
	display: "block",
	overflowX: "visible",
	overflowY: "visible",
	transform: "none",
	contain: "none",
	containerType: "normal",
	float: "none",
	maxWidth: "none",
	maxHeight: "none",
	padding: "0px",
	borderWidth: "0px",
};

function box(...children: HTMLElement[]): HTMLElement {
	const node = Object.assign(new HTMLElement(), {
		childElementCount: children.length,
		children,
		firstElementChild: children[0],
		childNodes: [],
		localName: "div",
		id: "",
		attributes: [],
		getAttribute: () => null,
		style: { ...style },
		matches: (selector: string) => selector === "div,span",
	});

	for (const child of children) {
		Object.assign(child, { parentElement: node });
	}

	return node;
}

const selector = "div#frame > div";

test("以前のセレクターが装飾用の囲みに一致しても、内側の対象を復元する", () => {
	using view = fixture();
	const item = box();
	const root = box(item);
	root.id = "frame";
	view.tree.set("div#frame", [root]);
	view.tree.set(selector, [item]);
	const stored = address(item, selector);

	const wrapped = box(box(item));
	wrapped.contains = (candidate) => candidate === item;
	view.tree.set("div#frame", [box(wrapped)]);
	view.tree.set(selector, [wrapped]);
	expect(match(stored)).toBe(item);

	wrapped.style.display = "grid";
	expect(match(stored)).toBeUndefined();
});

test("対象が二つに増えた場合は先頭を選ばない", () => {
	using view = fixture();
	const item = box();
	const root = box(item);
	root.id = "frame";
	view.tree.set("div#frame", [root]);
	const stored = address(item, selector);

	view.tree.set("div#frame", [box(item, box())]);
	view.tree.set(selector, [item]);
	expect(match(stored)).toBeUndefined();
});
