import { expect, test } from "bun:test";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

function lint(source: string, file = "src/extension/example.ts") {
	const cwd = mkdtempSync(join(tmpdir(), "extbox-lint-"));
	try {
		symlinkSync(resolve("node_modules"), join(cwd, "node_modules"), "dir");
		cpSync("biome.json", join(cwd, "biome.json"));
		cpSync("scripts/biome", join(cwd, "scripts/biome"), { recursive: true });
		const target = join(cwd, file);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, source);
		const result = Bun.spawnSync(
			[
				resolve("node_modules/.bin/biome"),
				"lint",
				"--max-diagnostics=none",
				file,
			],
			{ cwd },
		);

		return {
			code: result.exitCode,
			logs: result.stderr.toString() + result.stdout.toString(),
		};
	} finally {
		rmSync(cwd, { recursive: true, force: true });
	}
}

test("共有設定と固有ルールを同時に適用する", () => {
	const { logs } = lint(
		'import "@ui/layouts/card/Card"; export const enabled = true;',
	);
	expect(logs).toContain("naming/booleanPrefix");
	expect(logs).toContain("依存方向");
});

test.each([
	["import '@ui/layouts/card/Card';", "依存方向"],
	["export {panel} from '../app/panel';", "依存方向"],
	["type Page=import('@app/page').Page;", "依存方向"],
])("%s をエラーにする", (source, message) => {
	const { code, logs } = lint(source);
	expect(code, logs).toBe(1);
	expect(logs).toContain(message);
});

test.each([
	["ui", "extension"],
	["extension", "ui"],
	["web", "extension"],
	["web", "ui"],
])("%s から %s の参照を拒否する", (from, to) => {
	expect(
		lint(`import "@${to}/sample";`, `src/${from}/sample.ts`).logs,
	).toContain("依存方向");
});
test("機能間と画面間の直接依存を拒否する", () => {
	expect(
		lint('import "../beta/feature";', "src/features/alpha/feature.ts").logs,
	).toContain("依存方向");
	expect(
		lint('import "../options/Options";', "src/app/popup/Popup.tsx").logs,
	).toContain("互いに参照");
});

test.each([
	['browser.storage.sync.get("theme");', "保存キー"],
	['browser.storage.local.remove([key,"id"]);', "保存キー"],
	["browser.storage.local.set({id});", "保存キー"],
	['browser.storage.sync.set({["id"]:value});', "保存キー"],
	["browser.storage.sync.get({id:null});", "保存キー"],
	['document.createElement("button");', "操作部品"],
	['document.createElementNS(ns,"svg");', "操作部品"],
	['import { Switch } from "@ui/components/forms/Switch";', "SwitchRow"],
	['export const view = <input type="file" />;', "noRestrictedElements"],
])("%s を画面側で拒否する", (source, message) => {
	expect(lint(source, "src/features/sample/view.tsx").logs).toContain(message);
});

test("UI内部の要素、単位付きタイマーと計算済みキーを許可する", () => {
	const { code, logs } = lint(
		`
window.setTimeout(run,delayMs);
browser.storage.local.set({[key]:value});
browser.storage.sync.get([key]);
export const view = <input type="file" />;
`,
		"src/ui/sample.tsx",
	);
	expect(code, logs).toBe(0);
});

test.each([
	['document.createElement("button");', "src/ui/components/actions/Button.tsx"],
	['document.createElementNS(ns,"svg");', "src/ui/components/icons/Sun.tsx"],
	['document.createElement("div");', "src/features/sample/overlay.ts"],
	['new Option("選択");', "src/app/options/select.ts"],
	['document.createElement("button");', "src/ui/layouts/overlay/host.ts"],
])("UIの直接生成を拒否する %s %s", (source, file) => {
	expect(lint(source, file).logs).toContain("操作部品");
});

test("Shadow DOMの取り付け先は直接生成できる", () => {
	const { code, logs } = lint(
		'document.createElement("div");',
		"src/ui/layouts/overlay/host.ts",
	);
	expect(code, logs).toBe(0);
});
