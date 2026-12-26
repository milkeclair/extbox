import { expect, test } from "bun:test";
import { matchingPresets } from "./applicable";

test("パスの具体性が同じ場合だけ、端末で後から選んだ設定を優先する", () => {
	const original = Object.getOwnPropertyDescriptor(globalThis, "location");
	Object.defineProperty(globalThis, "location", {
		configurable: true,
		value: new URL("https://example.com/abc"),
	});

	try {
		const list = ["/a*", "/*c", "/a**", "/ab*", "/*", "/abc"].map(
			(pattern) => ({ pattern, id: pattern, name: pattern, entries: [] }),
		);
		const choices = ["/*c", "/a*", "/a**", "/*"].map((pattern, revision) => ({
			pattern,
			selection: `sync:${pattern}`,
			revision,
		}));
		expect(matchingPresets(list, choices).map((item) => item.pattern)).toEqual([
			"/*",
			"/a**",
			"/*c",
			"/a*",
			"/ab*",
			"/abc",
		]);
	} finally {
		if (original) {
			Object.defineProperty(globalThis, "location", original);
		} else {
			Reflect.deleteProperty(globalThis, "location");
		}
	}
});
