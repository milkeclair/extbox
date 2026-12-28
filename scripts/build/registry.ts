import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { validFeatureId } from "./validateId";

interface RegistryOptions {
	ids: string[];
	file: string;
	name: string;
}

function registry({
	ids,
	file,
	name,
	type = "ComponentType<PanelProps>",
}: RegistryOptions & { type?: string }) {
	const ext = type === "Importer" ? "ts" : "tsx";
	const custom = ids.filter((id) =>
		existsSync(`src/features/${id}/${file}.${ext}`),
	);

	return [
		...custom.map(
			(id, index) => `import ${name}${index} from "../features/${id}/${file}";`,
		),
		`export const ${name}: Partial<Record<string, ${type}>> = {`,
		...custom.map((id, index) => `"${id}": ${name}${index},`),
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
			...registry({ ids, file: "Settings", name: "panels" }),
			...registry({ ids, file: "Popup", name: "popups" }),
		].join("\n"),
	);

	writeFileSync(
		"src/generated/importers.ts",
		[
			'import type { Importer } from "@extension/backup/prepare";',
			...registry({
				ids,
				file: "backup/importData",
				name: "importers",
				type: "Importer",
			}),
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
