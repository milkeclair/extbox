import { expect, test } from "bun:test";
import { mergeEntries } from "./merge";
import { reassign } from "./reassign";
import { restorePreset } from "./restore";

function fixture() {
	const nodes = new Map<string, HTMLElement[]>();
	const globals: Record<string, unknown> = {
		document: {
			body: { contains: () => true },
			querySelectorAll: (selector: string) => nodes.get(selector) ?? [],
		},
		location: new URL("https://example.com/page"),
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
		nodes,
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

test("再指定した対象と以前の対象に同じ変更を保存し、両方があるときは適用しない", () => {
	using view = fixture();
	const old = { selector: "div#old", patch: { hidden: true } };
	const item = Object.assign(new HTMLElement(), {
		id: "next",
		localName: "div",
		isConnected: true,
	});
	view.nodes.set("div#next", [item]);
	const next = reassign({
		current: new Map(),
		entries: [old],
		index: 0,
		node: item,
	});
	expect(next.layout.get(item)?.hidden).toBe(true);

	const updated = { selector: "div#next", patch: { width: 480 } };
	const entries = mergeEntries(next.entries, [updated]);
	expect(entries).toHaveLength(1);
	expect(restorePreset({ entries })?.get(item)?.box).toMatchObject(
		updated.patch,
	);

	const previous = new HTMLElement();
	view.nodes.set(old.selector, [previous]);
	expect(restorePreset({ entries })).toBeUndefined();
	view.nodes.delete(updated.selector);
	expect(restorePreset({ entries })?.get(previous)?.box).toMatchObject(
		updated.patch,
	);
});
