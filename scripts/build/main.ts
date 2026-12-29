import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { createManifest } from "@app/manifest/create";
import { features } from "@generated/features";
import { bundle } from "./bundle";
import { bundlePage } from "./page";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
copyFileSync("public/icon.png", "dist/icon.png");
copyFileSync("LICENSE", "dist/LICENSE.txt");
copyFileSync("THIRD_PARTY_NOTICES.txt", "dist/THIRD_PARTY_NOTICES.txt");

const manifest = createManifest(features);

// AMO が署名時に非 ASCII 文字をエスケープするため、提出前から同じ表記に揃える。
const radix = 16;
const escapeDigits = 4;
const json = JSON.stringify(manifest, null, 2).replace(
	/[\u0080-\uffff]/g,
	(unit) =>
		`\\u${unit.charCodeAt(0).toString(radix).padStart(escapeDigits, "0")}`,
);
await Bun.write("dist/manifest.json", json);

await bundle({ file: "src/app/background/main.ts", name: "background" });

for (const feature of features) {
	if (feature.access?.onDemand) {
		await bundle({
			file: `src/features/${feature.id}/content.ts`,
			name: `${feature.id}.content`,
		});
	} else if (feature.access?.matches?.length) {
		await bundlePage(feature);
	}
}

await bundle({ file: "src/app/pages/App.tsx", name: "app" });

const html = [
	"<!doctype html>",
	'<html lang="ja">',
	'<meta charset="utf-8">',
	'<meta name="viewport" content="width=device-width, initial-scale=1">',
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

for (const { id } of features) {
	const file = `src/features/${id}/Page.tsx`;

	if (existsSync(file)) {
		await bundle({ file, name: id });
		await Bun.write(
			`dist/${id}.html`,
			html.replace("app.js", `${id}.js`).replace("app.css", `${id}.css`),
		);
	}
}
