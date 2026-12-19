import { existsSync, readdirSync, writeFileSync } from "node:fs";

export function validId(id: string) {
	return (
		/^[a-z][a-z0-9-]*$/.test(id) &&
		!["theme", "menus", "constructor"].includes(id)
	);
}

export function generate() {
	const ids = readdirSync("src/features")
		.filter((id) => existsSync(`src/features/${id}/feature.ts`))
		.sort();
	if (ids.some((id) => !validId(id))) throw Error("Invalid feature directory");

	// 設定画面の React と CSS がバックグラウンドにも入るのを避ける。
	const custom = ids.filter((id) =>
		existsSync(`src/features/${id}/Settings.tsx`),
	);

	writeFileSync(
		"src/settingsRegistry.ts",
		[
			'import type {ComponentType,ReactNode} from "react";',
			...custom.map(
				(id, i) => `import Settings${i} from "./features/${id}/Settings";`,
			),
			"export const panels:Record<string,ComponentType<{children:ReactNode}>> = {",
			...custom.map((id, i) => `"${id}": Settings${i},`),
			"};",
		].join("\n"),
	);

	const imports = ids.map(
		(id, index) => `import feature${index} from "./features/${id}/feature";`,
	);
	const entries = ids.map((id, index) => `{id:"${id}", ...feature${index}}`);

	writeFileSync(
		"src/registry.ts",
		[...imports, `export const features = [${entries.join(",")}];`, ""].join(
			"\n",
		),
	);
}

if (import.meta.main) generate();
