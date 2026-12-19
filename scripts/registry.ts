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
	writeFileSync(
		"src/registry.ts",
		ids
			.map((id, i) => `import feature${i} from "./features/${id}/feature";`)
			.join("\n") +
			"\nexport const features = [" +
			ids.map((id, i) => `{id:"${id}", ...feature${i}}`).join(",") +
			"];\n",
	);
}
if (import.meta.main) generate();
