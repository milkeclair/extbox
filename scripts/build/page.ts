import { resolve } from "node:path";
import type { Feature } from "@extension/feature/define";
import { bundle } from "./bundle";

export async function bundlePage(
	target: string,
	feature: Pick<Feature, "id" | "settings">,
) {
	// エントリーはメモリ上で作り、機能側で ID を重複して宣言しなくて済むようにする。
	const entry = "./content-entry.ts";
	const mount = resolve("src/extension/content/mount");
	const content = resolve("src/features", feature.id, "content");

	await bundle(target, {
		file: entry,
		name: `${feature.id}.content`,
		files: {
			[entry]: `
			import "@ui/styles/tokens/base.css";
			import "@ui/styles/reset/base.css";
			import { mount } from ${JSON.stringify(mount)};
			import definition from ${JSON.stringify(content)};
			mount({ id: "${feature.id}", definition, defaults: ${JSON.stringify(feature.settings ?? {})} });
		`,
		},
	});
}
