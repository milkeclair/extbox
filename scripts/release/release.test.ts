import { expect, test } from "bun:test";

const workflow = await Bun.file(".github/workflows/release.yml").text();

test("手動登録する Secret は Mozilla の署名用の2件だけ", () => {
	const names = Array.from(
		workflow.matchAll(/secrets\.(\w+)/g),
		([, name]) => name,
	);

	expect(names.sort()).toEqual(["AMO_JWT_ISSUER", "AMO_JWT_SECRET"]);
	expect(workflow).not.toContain("/immutable-releases");
});

test("公開ステップは GitHub が発行するトークンを使う", () => {
	expect(Bun.YAML.parse(workflow)).toMatchObject({
		jobs: {
			release: {
				permissions: { contents: "write" },
				steps: expect.arrayContaining([
					expect.objectContaining({
						run: expect.stringContaining("scripts/release/publish.sh"),
						env: expect.objectContaining({ GH_TOKEN: `\${{ github.token }}` }),
					}),
				]),
			},
		},
	});
});
