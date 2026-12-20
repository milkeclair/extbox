import { resolve } from "node:path";
import type { Feature } from "@core/feature/define";
import { bundle } from "./bundle";

export async function bundlePage(feature: Feature) {
	// エントリーはメモリ上で作り、機能側で ID を重複して宣言しなくて済むようにする。
	const entry = "./content-entry.ts";
	const mount = resolve("src/core/page/mount");
	const content = resolve("src/features", feature.id, "content");

	await bundle(entry, `${feature.id}.content`, {
		[entry]: `
			import { mount } from ${JSON.stringify(mount)};
			import definition from ${JSON.stringify(content)};
			mount("${feature.id}", definition, ${JSON.stringify(feature.settings ?? {})});
		`,
	});
}
