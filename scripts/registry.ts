import { existsSync, readdirSync, writeFileSync } from "node:fs";
export function generate() {
	const ids = readdirSync("src/features")
		.filter((id) => existsSync(`src/features/${id}/feature.ts`))
		.sort();
	if (ids.some((id) => !/^[a-z][a-z0-9-]*$/.test(id)))
		throw Error("Invalid feature directory");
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
