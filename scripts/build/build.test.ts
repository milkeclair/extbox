import { expect, test } from "bun:test";
import {
	cpSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

function copyProject(dir: string) {
	for (const file of [
		"scripts",
		"src",
		"public",
		"package.json",
		"tsconfig.json",
		"biome.json",
		"forme.json",
		"LICENSE",
		"THIRD_PARTY_NOTICES.txt",
	]) {
		cpSync(file, join(dir, file), {
			recursive: true,
			filter: (source) => source !== "src/generated",
		});
	}

	symlinkSync(resolve("node_modules"), join(dir, "node_modules"), "dir");
}

const buildTimeoutMs = 30000;

test(
	"生成した React UI とページ用 CSS だけの機能を一緒にビルドできる",
	async () => {
		// 機能が未登録でも実際のテンプレートを検証し、作業中のレジストリには触れない。
		const dir = mkdtempSync(join(tmpdir(), "extbox-"));

		function run(...args: string[]) {
			const result = Bun.spawnSync([process.execPath, ...args], { cwd: dir });

			if (result.exitCode) {
				throw Error(result.stdout.toString() + result.stderr.toString());
			}
		}

		try {
			copyProject(dir);

			for (const id of ["sample-ui", "sample-style"]) {
				run(
					"scripts/feature/create.ts",
					"--settings",
					"--popup",
					id,
					"--content",
					"--matches",
					"https://example.com/*",
				);
			}

			writeFileSync(
				join(dir, "src/features/sample-ui/content.module.css"),
				".container { --sample-ui: 1; }",
			);

			const style = join(dir, "src/features/sample-style");
			rmSync(join(style, "content.tsx"));
			writeFileSync(join(style, "page.css"), ".site-title { color: purple; }");
			writeFileSync(
				join(style, "content.ts"),
				`
      import { defineContent } from "@extension/content/define";
      import css from "./page.css" with { type: "text" };
      export default defineContent({ css });
    `,
			);

			run("run", "build");
			run("run", "forme", "check", "typescript/compiler");

			const output = (file: string) =>
				Bun.file(join(dir, "dist", "firefox", file)).text();
			await checkChrome(dir);
			expect(await output("manifest.json")).not.toMatch(/[\u0080-\uffff]/);
			expect(await output("sample-ui.content.js")).toContain("sample-ui");
			expect(await output("sample-ui.content.css")).toContain("--sample-ui");
			expect(await output("sample-style.content.js")).toContain(".site-title");
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	},
	buildTimeoutMs,
);

async function checkChrome(dir: string) {
	const chrome = await Bun.file(
		join(dir, "dist", "chrome", "manifest.json"),
	).json();
	expect(chrome.background).toEqual({ service_worker: "background.js" });
	expect(chrome.optional_permissions).not.toContain("webRequestBlocking");
	expect(chrome.browser_specific_settings).toBeUndefined();
}
