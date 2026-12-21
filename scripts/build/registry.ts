import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { validFeatureId } from "../feature/validateId";

interface RegistryOptions {
	ids: string[];
	file: string;
	name: string;
}

function panelRegistry({ ids, file, name }: RegistryOptions) {
	const custom = ids.filter((id) =>
		existsSync(`src/features/${id}/${file}.tsx`),
	);

	return [
		...custom.map(
			(id, index) => `import ${file}${index} from "../features/${id}/${file}";`,
		),
		`export const ${name}: Partial<Record<string, ComponentType<PanelProps>>> = {`,
		...custom.map((id, index) => `"${id}": ${file}${index},`),
		"};",
	];
}

export function generate() {
	mkdirSync("src/generated", { recursive: true });
	const ids = readdirSync("src/features")
		.filter((id) => existsSync(`src/features/${id}/feature.ts`))
		.sort();

	if (ids.some((id) => !validFeatureId(id))) {
		throw Error("Invalid feature directory");
	}

	// 設定画面の React と CSS がバックグラウンドにも入るのを避ける。
	writeFileSync(
		"src/generated/panels.ts",
		[
			'import type { PanelProps } from "@extension/feature/panel";',
			'import type { ComponentType } from "react";',
			...panelRegistry({ ids, file: "Settings", name: "panels" }),
			...panelRegistry({ ids, file: "Popup", name: "popups" }),
		].join("\n"),
	);

	const imports = ids.map(
		(id, index) => `import feature${index} from "../features/${id}/feature";`,
	);
	const entries = ids.map((id, index) => `{id:"${id}", ...feature${index}}`);

	writeFileSync(
		"src/generated/features.ts",
		[
			'import type { Feature } from "@extension/feature/define";',
			...imports,
			`export const features: Feature[] = [${entries.join(",")}];`,
			"",
		].join("\n"),
	);
}

if (import.meta.main) {
	generate();
}
