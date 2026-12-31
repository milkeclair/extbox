import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { createManifest } from "@app/manifest/create";
import { features } from "@generated/features";
import { bundle } from "./bundle";
import { chromeManifest } from "./chrome/manifest";
import { bundlePage } from "./page";
import { targets } from "./target";

for (const target of targets) {
	const dir = `dist/${target}`;
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(dir, { recursive: true });
	copyFileSync("public/icon.png", `${dir}/icon.png`);
	copyFileSync("LICENSE", `${dir}/LICENSE.txt`);
	copyFileSync("THIRD_PARTY_NOTICES.txt", `${dir}/THIRD_PARTY_NOTICES.txt`);

	const base = createManifest(features);
	const manifest = target === "firefox" ? base : chromeManifest(base);

	// AMO が署名時に非 ASCII 文字をエスケープするため、提出前から同じ表記に揃える。
	const radix = 16;
	const escapeDigits = 4;
	const json = JSON.stringify(manifest, null, 2).replace(
		/[\u0080-\uffff]/g,
		(unit) =>
			`\\u${unit.charCodeAt(0).toString(radix).padStart(escapeDigits, "0")}`,
	);
	await Bun.write(`${dir}/manifest.json`, json);

	await bundle(target, {
		file: "src/app/background/main.ts",
		name: "background",
	});

	for (const feature of features) {
		if (feature.access?.onDemand) {
			await bundle(target, {
				file: `src/features/${feature.id}/content.ts`,
				name: `${feature.id}.content`,
			});
		} else if (feature.access?.matches?.length) {
			await bundlePage(target, feature);
		}
	}

	await bundle(target, { file: "src/app/pages/App.tsx", name: "app" });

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
		await Bun.write(`${dir}/${page}.html`, html);
	}

	if (target === "chrome") {
		await bundle(target, {
			file: "src/features/media-downloader/transfer/offscreen.ts",
			name: "offscreen",
		});
		await bundle(target, {
			file: "src/adapters/chrome/media/content.ts",
			name: "media-reader",
		});
		await Bun.write(
			`${dir}/offscreen.html`,
			'<!doctype html><meta charset="utf-8"><script src="offscreen.js"></script>',
		);

		await bundle(target, {
			file: "src/adapters/chrome/commands/content.ts",
			name: "commands",
		});
	}
}
