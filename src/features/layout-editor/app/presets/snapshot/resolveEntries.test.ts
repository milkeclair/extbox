import { expect, test } from "bun:test";
import { resolveEntries } from "./resolveEntries";

const flow = {
	axis: "width" as const,
	gap: 0,
	parts: [
		{ tile: 0, weight: 1 },
		{ tile: 1, weight: 1 },
	],
};
const entries = [
	{ selector: "main", patch: { flow } },
	{ selector: "aside", patch: {} },
];

test("分割相手と親を共有する候補だけを選び、同じ親で重複したら適用しない", () => {
	const parent = {};
	const main = { parentElement: parent };
	const side = { parentElement: parent };
	const others = [{ parentElement: main }, side];

	const original = ["document", "HTMLElement"].map((key) => ({
		key,
		descriptor: Object.getOwnPropertyDescriptor(globalThis, key),
	}));
	const page = {
		body: { contains: () => true },
		querySelectorAll: (selector: string) =>
			selector === "main" ? [main] : others,
	};

	try {
		Object.defineProperty(globalThis, "document", {
			value: page,
			configurable: true,
		});
		Object.defineProperty(globalThis, "HTMLElement", {
			value: Object,
			configurable: true,
		});

		expect(Object.is(resolveEntries(entries)[1], side)).toBe(true);
		others.push({ parentElement: parent });
		expect(resolveEntries(entries)[1]).toBeUndefined();
	} finally {
		for (const { key, descriptor } of original) {
			if (descriptor) {
				Object.defineProperty(globalThis, key, descriptor);
			} else {
				Reflect.deleteProperty(globalThis, key);
			}
		}
	}
});
