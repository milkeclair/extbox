import { expect, test } from "bun:test";
import { createManifest } from "@app/manifest";

const feature = {
	id: "reader",
	name: "例",
	description: "",
	action: { title: "開く", command: true, async run() {} },
	commands: { next: { title: "次へ", shortcut: "Alt+Right", async run() {} } },
};

test("複数のコマンドを manifest に登録する", () => {
	expect(Object.keys(createManifest([feature]).commands)).toEqual([
		"reader",
		"reader.next",
	]);
});
