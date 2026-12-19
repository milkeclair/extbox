import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { version } from "../package.json";
import { generate } from "./registry";

generate();
const { features } = await import("../src/registry");
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
copyFileSync("public/icon.png", "dist/icon.png");
const origins = [...new Set(features.flatMap((f) => f.matches ?? []))];
const manifest = {
	manifest_version: 3,
	web_accessible_resources: features.flatMap((f) =>
		f.matches?.length
			? [{ resources: [`${f.id}.content.css`], matches: f.matches }]
			: [],
	),
	commands: Object.fromEntries(
		features
			.filter((f) => f.action?.command)
			.map((f) => [f.id, { description: f.action?.title }]),
	),
	name: "Extbox",
	version,
	browser_specific_settings: {
		gecko: {
			id: "extbox@milkeclair.com",
			strict_min_version: "140.0",
			data_collection_permissions: { required: ["none"] },
		},
	},
	icons: { 128: "icon.png" },
	action: { default_icon: "icon.png", default_popup: "popup.html" },
	options_ui: { page: "options.html", open_in_tab: true },
	permissions: [
		"storage",
		"activeTab",
		"menus",
		...(origins.length ? ["scripting"] : []),
	],
	optional_permissions: [
		...new Set(features.flatMap((f) => f.permissions ?? [])),
	],
	optional_host_permissions: origins,
	background: { scripts: ["background.js"] },
};
await Bun.write("dist/manifest.json", JSON.stringify(manifest, null, 2));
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
await bundle("src/entrypoints/background.ts", "background");
for (const feature of features)
	if (feature.matches?.length)
		await bundle(
			`src/features/${feature.id}/content.ts`,
			`${feature.id}.content`,
		);
await bundle("src/entrypoints/app.tsx", "app");
for (const page of ["popup", "options"]) {
	await Bun.write(
		`dist/${page}.html`,
		`<!doctype html><html lang="ja"><meta charset="utf-8"><title>Extbox</title><link rel="stylesheet" href="app.css"><body><div id="root"></div><script src="app.js"></script></body></html>`,
	);
}
