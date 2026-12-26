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

	const waits = result.stdout.toString().match(/^waiting$/gm)?.length ?? 0;

	return {
		waits,
		warning: result.stderr.toString().includes("::warning::"),
		published: result.stdout.toString().includes("published"),
		status: result.exitCode,
		verified: /^verified$/m.test(
			result.stdout.toString() + result.stderr.toString(),
		),
	};
}

test("XPI と審査用ソースのチェックサムが実ファイルに一致する", () => {
	const result = Bun.spawnSync([
		"bash",
		"scripts/release/publish/publish.test.sh",
		"checksums",
	]);
	expect(result.exitCode).toBe(0);
});

test("通常の公開は証明がなくても完了する", () => {
	expect(publish({ release: { draft: false, immutable: false } })).toEqual({
		waits: 0,
		status: 0,
		warning: false,
		published: true,
		verified: false,
	});
});

test("immutable な公開物はリリース証明も検証する", () => {
	expect(publish({ release: { draft: false, immutable: true } })).toEqual({
		waits: 0,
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
		waits: 0,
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
			waits: 0,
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

const maxRetries = 6;

test("証明の反映が遅れても最後の再試行で検証できる", () => {
	const result = publish({
		release: { draft: false, immutable: true },
		scenario: "delayed",
	});
	expect(result.waits).toBe(maxRetries);
	expect(result.status).toBe(0);
	expect(result.verified).toBe(true);
});

test("証明を取得できないまま再試行上限に達したら失敗する", () => {
	const result = publish({
		release: { draft: false, immutable: true },
		scenario: "absent",
	});
	expect(result.waits).toBe(maxRetries);
	expect(result.status).toBe(1);
	expect(result.verified).toBe(false);
});

test("終了コードが同じでも別のタグの証明なら待機しない", () => {
	const result = publish({
		release: { draft: false, immutable: true },
		scenario: "other_tag",
	});
	expect(result.status).toBe(1);
	expect(result.waits).toBe(0);
});
