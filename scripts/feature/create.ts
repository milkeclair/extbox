import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { generate } from "../build/registry";
import { validFeatureId } from "../build/validateId";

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

if (positionals.length !== 1 || !id || !validFeatureId(id)) {
	throw Error(
		"bun run create-feature <lowercase-id> [--content --matches https://example.com/*] [--settings]",
	);
}

if (process.stdin.isTTY && !Object.keys(values).length) {
	values.name = prompt("機能名", id) ?? id;
	values.category = prompt("カテゴリ", "utility") ?? "utility";
	values.content = confirm("Content Script と CSS Modules を追加しますか？");

	if (values.content) {
		values.matches = prompt("対象サイト") ?? "";
	}

	values.settings = confirm("設定画面を追加しますか？");
	values.background = confirm("バックグラウンド処理を追加しますか？");
	values.popup = confirm("ポップアップに表示しますか？");
	values.menu = confirm("右クリックメニューに表示しますか？");
	values.command = confirm("ショートカットに登録しますか？");
}

const hasPattern = values.matches !== undefined;

if (
	Boolean(values.content) !== hasPattern ||
	(values.content && !/^https?:\/\/[^/]+\/.*$/.test(values.matches ?? ""))
) {
	throw Error("--content と --matches を一緒に指定してください");
}

function actionSource() {
	const { popup, menu, command, content, background } = values;
	const needsAction = popup || menu || command || (!content && !background);

	if (!needsAction) {
		return "";
	}

	return `action: {
  title: "${id}",
  popup: ${popup ?? !menu},
  menu: ${menu ?? !popup},
  command: ${Boolean(command)},
  async run(url) {
    console.info(new URL(url).origin)
  },
},`;
}

function featureSource() {
	const lines = ['import { defineFeature } from "@extension/feature/define";'];

	if (values.background) {
		lines.push('import { background } from "./background";');
	}

	lines.push(
		"export default defineFeature({",
		"info: {",
		`name: ${JSON.stringify(values.name || id)},`,
		`category: ${JSON.stringify(values.category || "utility")},`,
		'description: "",',
		"},",
	);

	if (values.content) {
		lines.push(`access: { matches: [${JSON.stringify(values.matches)}] },`);
	}

	if (values.settings) {
		lines.push("settings: { example: false },");
	}

	if (values.background) {
		lines.push("background,");
	}

	lines.push(actionSource(), "});");

	return lines.join("\n");
}

function writeTemplate(file: string) {
	const source = readFileSync(
		`${import.meta.dir}/templates/${file}.tpl`,
		"utf8",
	);

	writeFileSync(`${dir}/${file}`, source.replaceAll("{{id}}", id));
}

const dir = `src/features/${id}`;
mkdirSync(dir);
writeFileSync(`${dir}/feature.ts`, featureSource());

if (values.background) {
	writeTemplate("background.ts");
}

if (values.content) {
	writeTemplate("content.tsx");
	writeTemplate("content.module.css");
}

if (values.settings) {
	writeTemplate("Settings.tsx");

	if (values.popup) {
		writeTemplate("Popup.tsx");
	}

	writeTemplate("Settings.module.css");
}

generate();

const result = Bun.spawnSync(["bun", "run", "biome", "check", "--write", dir], {
	stderr: "inherit",
});

if (result.exitCode) {
	process.exit(result.exitCode);
}

console.log(dir);
