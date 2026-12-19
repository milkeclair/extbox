import { mkdirSync, writeFileSync } from "node:fs";
import { generate } from "./registry";

const [id, ...args] = process.argv.slice(2);
const content = args.includes("--content");
const matches = args[args.indexOf("--matches") + 1];
if (
	!id ||
	!/^[a-z][a-z0-9-]*$/.test(id) ||
	args.some(
		(v, i) =>
			!["--content", "--matches", "--settings"].includes(v) &&
			args[i - 1] !== "--matches",
	) ||
	content !== args.includes("--matches") ||
	(content && !/^https?:\/\/.+\//.test(matches ?? ""))
)
	throw Error(
		'bun run create-feature name [--content --matches "https://example.com/*"] [--settings]',
	);
const dir = `src/features/${id}`;
mkdirSync(dir);
writeFileSync(
	`${dir}/feature.ts`,
	`import { defineFeature } from "../../core/feature/defineFeature";
export default defineFeature({
 name: "${id}",
 description: "",
 ${content ? `matches: [${JSON.stringify(matches)}],` : `action: { title: "${id}", async run(url) { console.info(new URL(url).origin) } },`}
 ${args.includes("--settings") ? 'settings: { example: "サンプル設定" },' : ""}
});
`,
);
if (content) writeFileSync(`${dir}/content.ts`, `console.info("${id}");\n`);
generate();
Bun.spawnSync(["bun", "run", "biome", "check", "--write", dir]);
console.log(dir);
