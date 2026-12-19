import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { generate, validId } from "./registry";

const { positionals, values } = parseArgs({
	args: process.argv.slice(2),
	allowPositionals: true,
	options: {
		content: { type: "boolean" },
		matches: { type: "string" },
		settings: { type: "boolean" },
		popup: { type: "boolean" },
		menu: { type: "boolean" },
		command: { type: "boolean" },
		background: { type: "boolean" },
		name: { type: "string" },
		category: { type: "string" },
	},
});
const [id] = positionals;
if (positionals.length !== 1 || !id || !validId(id))
	throw Error(
		"bun run create-feature <lowercase-id> [--content --matches https://example.com/*] [--settings]",
	);
if (process.stdin.isTTY && !Object.keys(values).length) {
	values.name = prompt("機能名", id) ?? id;
	values.category = prompt("カテゴリ", "utility") ?? "utility";
	values.content = confirm("Content Script と CSS Modules を追加しますか？");
	if (values.content) values.matches = prompt("対象サイト") ?? "";
	values.settings = confirm("設定画面を追加しますか？");
	values.background = confirm("バックグラウンド処理を追加しますか？");
	values.popup = confirm("ポップアップに表示しますか？");
	values.menu = confirm("右クリックメニューに表示しますか？");
	values.command = confirm("ショートカットに登録しますか？");
}
if (
	values.content
		? !/^https?:\/\/[^/]+\/.*$/.test(values.matches ?? "")
		: values.matches !== undefined
)
	throw Error("--content と --matches を一緒に指定してください");
const action =
	values.popup ||
	values.menu ||
	values.command ||
	(!values.content && !values.background);
const dir = `src/features/${id}`;
mkdirSync(dir);
function write(file: string, text: string) {
	writeFileSync(`${dir}/${file}`, text);
}
write(
	"feature.ts",
	`${values.background ? 'import { background } from "./background";' : ""}
import { defineFeature } from "../../core/feature/defineFeature";
export default defineFeature({
 name: ${JSON.stringify(values.name || id)},
 category: ${JSON.stringify(values.category || "utility")},
 description: "",
 ${values.content ? `matches: [${JSON.stringify(values.matches)}],` : ""}
 ${values.settings ? 'settings: { example: "サンプル設定" },' : ""}
 ${values.background ? "background," : ""}
 ${action ? `action: { title: "${id}",popup:${values.popup ?? !values.menu},menu:${values.menu ?? !values.popup},command:${!!values.command},async run(url) { console.info(new URL(url).origin) } },` : ""}
});
`,
);
if (values.background)
	write(
		"background.ts",
		`export function background():undefined{console.info("${id}")}\n`,
	);
if (values.content) {
	write(
		"content.ts",
		`import {mount} from "../../core/feature/content"
import styles from "./content.module.css"
mount("${id}",root=>{
const element=document.createElement("div")
element.className=styles.container
root.append(element)
})`,
	);
	write("content.module.css", ".container { display: block; }\n");
}
if (values.settings) {
	write(
		"Settings.tsx",
		`import type {ReactNode} from "react"
import styles from "./Settings.module.css"
export default function Settings({children}:{children:ReactNode}){return <div className={styles.settings}>{children}</div>}`,
	);
	write("Settings.module.css", ".settings {display: grid;}\n");
}
generate();
const result = Bun.spawnSync(["bun", "run", "biome", "check", "--write", dir], {
	stderr: "inherit",
});
if (result.exitCode) process.exit(result.exitCode);
console.log(dir);
