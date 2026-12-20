import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { createManifest } from "@app/manifest";
import { bundle } from "./bundle";
import { bundlePage } from "./page";
import { generate } from "./registry";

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

await bundle({ file: "src/app/background/main.ts", name: "background" });

for (const feature of features) {
	if (feature.onDemand) {
		await bundle({
			file: `src/features/${feature.id}/content.ts`,
			name: `${feature.id}.content`,
		});
	} else if (feature.matches?.length) {
		await bundlePage(feature);
	}
}

await bundle({ file: "src/app/view/App.tsx", name: "app" });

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
