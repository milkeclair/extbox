import { expect, test } from "bun:test";

interface PublishOptions {
	release: { draft: boolean; immutable?: boolean | string };
	verifyStatus?: number;
	scenario?: string;
}

function publish({
	release,
	verifyStatus = 0,
	scenario = "success",
}: PublishOptions) {
	const result = Bun.spawnSync([
		"bash",
		"scripts/release/publish/publish.test.sh",
		scenario,
		JSON.stringify(release),
		String(verifyStatus),
	]);

	return {
		warning: result.stderr.toString().includes("::warning::"),
		published: result.stdout.toString().includes("published"),
		status: result.exitCode,
		verified: result.stdout.toString().includes("verified"),
	};
}

test("更新情報の XPI ハッシュと配布用チェックサムが実ファイルに一致する", () => {
	const result = Bun.spawnSync([
		"bash",
		"scripts/release/publish/publish.test.sh",
		"updates",
	]);
	expect(result.exitCode).toBe(0);
});

test("通常の公開は証明がなくても完了する", () => {
	expect(publish({ release: { draft: false, immutable: false } })).toEqual({
		status: 0,
		warning: false,
		published: true,
		verified: false,
	});
});

test("immutable な公開物はリリース証明も検証する", () => {
	expect(publish({ release: { draft: false, immutable: true } })).toEqual({
		status: 0,
		warning: false,
		published: true,
		verified: true,
	});
});

test("リリース証明の検証失敗を伝える", () => {
	expect(
		publish({ release: { draft: false, immutable: true }, verifyStatus: 7 }),
	).toEqual({
		status: 7,
		warning: false,
		published: true,
		verified: true,
	});
});

test("下書きのままなら失敗する", () => {
	expect(
		publish({ release: { draft: true, immutable: false } }).status,
	).not.toBe(0);
});

for (const immutable of [undefined, "false"]) {
	test(`immutable が不明なら公開後に未検証を警告する (${immutable})`, () => {
		expect(publish({ release: { draft: false, immutable } })).toEqual({
			status: 0,
			verified: false,
			warning: true,
			published: true,
		});
	});
}

for (const scenario of ["missing", "corrupt", "changed"]) {
	test(`添付物の不足やハッシュ不一致は公開前に停止する (${scenario})`, () => {
		const result = publish({
			release: { draft: false, immutable: false },
			verifyStatus: 0,
			scenario,
		});
		expect(result.status).not.toBe(0);
		expect(result.published).toBe(false);
	});
}
