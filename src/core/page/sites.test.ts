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
