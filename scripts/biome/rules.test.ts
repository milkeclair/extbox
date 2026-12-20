import { expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

function lint(source: string, file = "src/core/example.ts") {
	const cwd = mkdtempSync(join(tmpdir(), "extbox-lint-"));
	try {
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

test("型と値の同居・座標・3語の名前・早期returnを許可する", () => {
	const { code, logs } = lint(`
 export interface Point {x:number;y:number}
 export function readUrlPath({x,y}:Point) {
 if (x===y) {return x;}
 const offsets = [x, y] as const;

 return offsets;
 }
 `);
	expect(code, logs).toBe(0);
});

test.each([
	["export const first=1, second=2;", "値の export"],
	["export {first,second} from './other';", "値の export"],
	["export * from './other';", "公開する値"],
	["function first() {}\nfunction second() {}", "関数の間"],
	["function load() {run();\nreturn true;}", "return の前"],
	["const n=1;", "具体的な名前"],
	["const state={};", "具体的な名前"],
	["function getActiveTabUrl(){}", "3単語"],
	["type ActiveURLParserOptions = string;", "3単語"],
	["const READ_APP_THEME_KEY=1;", "3単語"],
	["function load(one,two,three,four,five){}", "引数は4個"],
	["const page=input as Page;", "型アサーション"],
	["const page=<Page>input;", "型アサーション"],
	["for(let index=0;index<3;index++){}", "let を"],
	["class Panel {}", "クラスを"],
	["import '@ui/layout/Card';", "依存方向"],
	["export {panel} from '../app/panel';", "依存方向"],
	["void import('../features/demo');", "依存方向"],
	["type Page=import('@app/page').Page;", "依存方向"],
])("%s をエラーにする", (source, message) => {
	const { code, logs } = lint(source);
	expect(code, logs).toBe(1);
	expect(logs).toContain(message);
});

test("機能間と画面間の直接依存を拒否する", () => {
	expect(
		lint('import "../beta/feature";', "src/features/alpha/feature.ts").logs,
	).toContain("依存方向");
	expect(
		lint('import "../options/Options";', "src/app/view/popup/Popup.tsx").logs,
	).toContain("互いに参照");
});
