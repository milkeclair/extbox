import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { createManifest } from "../src/manifest";
import { generate } from "./registry";

async function bundle(
	file: string,
	name: string,
	files?: Record<string, string>,
) {
	const result = await Bun.build({
		entrypoints: [file],
		files,
		outdir: "dist",
		naming: `${name}.[ext]`,
		target: "browser",
		format: "iife",
		minify: true,
		define: { "process.env.NODE_ENV": '"production"' },
	});

	if (!result.success) throw new AggregateError(result.logs);
}

// 静的 import では初回ビルド時に未生成のレジストリを解決してしまう。
generate();
const { features } = await import("@generated/features");

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
copyFileSync("public/icon.png", "dist/icon.png");
copyFileSync("LICENSE", "dist/LICENSE.txt");
copyFileSync("THIRD_PARTY_NOTICES.txt", "dist/THIRD_PARTY_NOTICES.txt");

const manifest = createManifest(features);
await Bun.write("dist/manifest.json", JSON.stringify(manifest, null, 2));

await bundle("src/entrypoints/background.ts", "background");

for (const feature of features) {
	if (!feature.matches?.length) continue;

	// エントリーはメモリ上で作り、機能側で ID を重複して宣言しなくて済むようにする。
	const entry = "./content-entry.ts";
	const mount = resolve("src/core/feature/mount");
	const content = resolve("src/features", feature.id, "content");

	await bundle(entry, `${feature.id}.content`, {
		[entry]: `
			import { mount } from ${JSON.stringify(mount)};
			import definition from ${JSON.stringify(content)};
			mount("${feature.id}", definition, ${JSON.stringify(feature.settings ?? {})});
		`,
	});
}

await bundle("src/entrypoints/app.tsx", "app");

const html = [
	"<!doctype html>",
	'<html lang="ja">',
	'<meta charset="utf-8">',
	"<title>Extbox</title>",
	'<link rel="stylesheet" href="app.css">',
	"<body>",
	'<div id="root"></div>',
	'<script src="app.js"></script>',
	"</body>",
	"</html>",
].join("");

for (const page of ["popup", "options"]) {
	await Bun.write(`dist/${page}.html`, html);
}
