import { expect, test } from "bun:test";
import { createManifest } from "@app/manifest/create";

test("手動起動用のサイト権限は任意で、常時注入の対象には含めない", () => {
	const manifest = createManifest([
		{
			id: "editor",
			info: { name: "Editor", description: "" },
			access: { onDemand: true },
		},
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
	info: { name: "例", description: "" },
	action: { title: "開く", command: true, async run() {} },
	commands: {
		next: {
			title: "次へ",
			shortcut: ["Alt", "Right"] as const,
			async run() {},
		},
	},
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

test("プライベートウィンドウを除外し、プリセットの共有データをインストール時に申告する", () => {
	const manifest = createManifest([]);
	const platforms = manifest.browser_specific_settings;
	expect(manifest.incognito).toBe("not_allowed");
	expect(platforms?.gecko?.update_url).toBeUndefined();
	expect(platforms?.gecko?.data_collection_permissions?.required).toEqual([
		"browsingActivity",
		"websiteContent",
	]);
	expect(platforms?.gecko?.strict_min_version).toBe("140.0");
	expect(platforms?.gecko_android?.strict_min_version).toBe("142.0");
});

test("通信の対象サイトを任意権限として申告し、常時注入用のファイルは公開しない", () => {
	const manifest = createManifest([
		{
			...feature,
			access: {
				origins: ["https://*/*"],
				permissions: ["downloads"],
				optional: ["webRequest"],
			},
		},
	]);

	expect(manifest.permissions).toContain("scripting");
	expect(manifest.optional_permissions).toEqual(["downloads", "webRequest"]);
	expect(manifest.optional_host_permissions).toContain("https://*/*");
	expect(manifest.web_accessible_resources).toEqual([]);
});
