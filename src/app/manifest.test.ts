import { expect, test } from "bun:test";
import { createManifest } from "@app/manifest";

test("手動起動用のサイト権限は任意で、常時注入の対象には含めない", () => {
	const manifest = createManifest([
		{ id: "editor", name: "Editor", description: "", onDemand: true },
	]);
	expect(manifest.permissions).toContain("scripting");
	expect(manifest.optional_host_permissions).toEqual([
		"https://*/*",
		"http://*/*",
	]);
	expect(manifest.web_accessible_resources).toEqual([]);
	expect(createManifest([]).permissions).not.toContain("scripting");
});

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
