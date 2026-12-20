import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { createManifest } from "../src/manifest";
import { generate } from "./registry";

async function bundle(file: string, name: string) {
	const result = await Bun.build({
		entrypoints: [file],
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
const { features } = await import("../src/registry");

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

	await bundle(
		`src/features/${feature.id}/content.ts`,
		`${feature.id}.content`,
	);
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
