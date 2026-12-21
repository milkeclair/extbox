import { expect, test } from "bun:test";
import { createManifest } from "@app/manifest";

const feature = {
	id: "reader",
	info: { name: "例", description: "" },
	action: { title: "開く", command: true, async run() {} },
	commands: { next: { title: "次へ", shortcut: "Alt+Right", async run() {} } },
};

test("複数のコマンドを manifest に登録する", () => {
	expect(Object.keys(createManifest([feature]).commands ?? {})).toEqual([
		"reader",
		"reader.next",
	]);
});

test("対象サイトと追加権限を機能定義から登録する", () => {
	const matches = ["https://example.com/*"];
	const manifest = createManifest([
		{ ...feature, access: { matches, permissions: ["tabs"] } },
	]);

	expect(manifest.optional_host_permissions).toEqual(matches);
	expect(manifest.optional_permissions).toEqual(["tabs"]);
	expect(manifest.permissions).toContain("scripting");
	expect(manifest.web_accessible_resources).toEqual([
		{ resources: ["reader.content.css"], matches },
	]);
});
