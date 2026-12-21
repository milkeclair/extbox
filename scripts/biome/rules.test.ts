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

function lint(source: string, file = "src/core/example.ts") {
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

const statementOverflow = 21;

test.each([
	["export const first=1, second=2;", "値の export"],
	["export {first,second} from './other';", "値の export"],
	["export * as other from './other';", "公開する値"],
	["export * from './other';", "公開する値"],
	["function first() {}\nfunction second() {}", "関数の間"],
	["function load() {run();\nreturn true;}", "return の前"],
	["export {first} from './other';", "再 export"],
	["function save(ready:boolean){}", "真偽値には"],
	["const ready=false;", "真偽値には"],
	["function save(value:string){value='';}", "noParameterAssign"],
	["invoke(key,false);", "真偽値の位置引数"],
	["function run(){start();\nif(ok){go();}}", "分岐・ループ"],
	["function run(){while(ok){go();}\nend();}", "分岐・ループ"],
	[
		"const aa=0;const bb=0;const cc=0;const dd=0;const ee=0;const ff=0;",
		"連続する宣言",
	],
	["type Result=ReturnType<ReturnType<typeof run>>;", "ユーティリティ型"],
	["function move(box:{x:number;y:number;size:number}){}", "インライン型"],
	["const run=()=>()=>()=>()=>0;", "関数のネスト"],
	[
		`function run(){${"go();".repeat(statementOverflow)}}`,
		"noExcessiveStatementsPerFunction",
	],
	["setTimeout(run,123);", "noMagicNumbers"],
	["const n=1;", "具体的な名前"],
	["const state={};", "具体的な名前"],
	["function getActiveTabUrl(){}", "3単語"],
	["type ActiveURLParserOptions = string;", "3単語"],
	["const READ_APP_THEME_KEY=1;", "3単語"],
	["function load(one,two,three){}", "3引数"],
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

test("名前付きの型、異種の型の組み合わせ、既定のパネルの共有を許可する", () => {
	const { code, logs } = lint(`
 type Position={x:number;y:number;size:number};
 type Snapshot=Awaited<ReturnType<typeof load>>;
 export { default } from "./Settings";
 `);
	expect(code, logs).toBe(0);
});

test("文数・宣言・ネストの上限ちょうどを許可する", () => {
	const limit = 20;
	const { code, logs } = lint(`
 export function run(isReady:boolean, key:string){
 const aa=0;const bb=0;const cc=0;const dd=0;const ee=0;

 const callback=()=>()=>key;

 if(isReady){go(aa,bb,cc,dd,ee,callback);}
 }

 function sequence(){

 ${"go();".repeat(limit)}
 }
 `);
	expect(code, logs).toBe(0);
});

test.each([
	["setInterval(run,delay);", "待ち時間"],
	["window.setTimeout(run,options.delay);", "待ち時間"],
	['browser.storage.sync.get("theme");', "保存キー"],
	['browser.storage.local.remove([key,"id"]);', "保存キー"],
	["browser.storage.local.set({id});", "保存キー"],
	['browser.storage.sync.set({["id"]:value});', "保存キー"],
	["browser.storage.sync.get({id:null});", "保存キー"],
	['document.createElement("button");', "操作部品"],
	['document.createElementNS(ns,"svg");', "操作部品"],
	['import { Switch } from "@ui/forms/Switch";', "SwitchRow"],
	['export const view = <input type="file" />;', "noRestrictedElements"],
])("%s を画面側で拒否する", (source, message) => {
	expect(lint(source, "src/features/sample/view.tsx").logs).toContain(message);
});

test("UI内部の要素、単位付きタイマーと計算済みキーを許可する", () => {
	const { code, logs } = lint(
		`
document.createElement("button");
window.setTimeout(run,delayMs);
browser.storage.local.set({[key]:value});
browser.storage.sync.get([key]);
export const view = <input type="file" />;
`,
		"src/ui/sample.tsx",
	);
	expect(code, logs).toBe(0);
});
