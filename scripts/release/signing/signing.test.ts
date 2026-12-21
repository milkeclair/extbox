import { expect, test } from "bun:test";
import {
	chmodSync,
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function installFixtures(file: (name: string) => string) {
	for (const cli of ["gh", "bunx", "git", "find", "unzip"]) {
		const target = file(`bin/${cli}`);
		copyFileSync(join(import.meta.dir, "signing.test.sh"), target);
		const ownerOnly = 0o700;
		chmodSync(target, ownerOnly);
	}
}

function checkLogs(logs: string, exposure: string) {
	expect(/private-output|fixture-(github|issuer|secret)/.test(logs)).toBe(
		false,
	);
	expect(existsSync(exposure)).toBe(false);
}

interface InvokeOptions {
	cwd: string;
	script: string;
	scenario: string;
	args?: string[];
}

function invoke({ cwd, script, scenario, args = [] }: InvokeOptions) {
	const result = Bun.spawnSync(
		["/bin/bash", join(import.meta.dir, script), "0.1.0", ...args],
		{
			cwd,
			env: {
				PATH: `${join(cwd, "bin")}:/usr/bin:/bin:/sbin`,
				GH_TOKEN: "fixture-github",
				...(script === "sign.sh" && {
					RUNNER_TEMP: cwd,
					GITHUB_OUTPUT: join(cwd, "output"),
					WEB_EXT_API_KEY: "fixture-issuer",
					WEB_EXT_API_SECRET: scenario === "missing" ? "" : "fixture-secret",
				}),
				SCENARIO: scenario,
			},
		},
	);

	checkLogs(
		result.stdout.toString() + result.stderr.toString(),
		join(cwd, "exposure"),
	);

	return result.exitCode;
}

function createDraft(existing?: string) {
	const cwd = mkdtempSync(join(tmpdir(), "extbox-signing-"));
	const file = (name: string) => join(cwd, name);

	const write = (name: string) => writeFileSync(file(name), "fixture");

	for (const dir of ["draft", "dist", "bin"]) {
		mkdirSync(file(dir));
	}

	write("dist/manifest.json");
	write("dist/app.js");

	if (existing) {
		write(existing);
	}

	installFixtures(file);

	function run(step: "source" | "sign", scenario = "success") {
		if (step === "source") {
			return invoke({ cwd, script: "../source/archive.sh", scenario });
		}

		writeFileSync(file("output"), "");
		const status = invoke({ cwd, script: "sign.sh", scenario });
		const output = readFileSync(file("output"), "utf8").trim();

		if (status !== 0) {
			expect(output).toBe("");

			return status;
		}

		expect(output.startsWith(`signed=${cwd}/extbox.`)).toBe(true);

		return invoke({
			cwd,
			script: "verify-and-upload.sh",
			scenario,
			args: [output.slice("signed=".length)],
		});
	}

	return {
		run,
		pending: () => existsSync(file("draft/signing-pending.txt")),
		saved: () => existsSync(file("draft/extbox-0.1.0.xpi")),
		attempts: () =>
			existsSync(file("attempts"))
				? readFileSync(file("attempts"), "utf8")
				: "",
		[Symbol.dispose]: () => rmSync(cwd, { recursive: true, force: true }),
	};
}

for (const scenario of ["success", "cose"]) {
	test(`既知の署名メタデータと一致する配布物を保存する (${scenario})`, () => {
		using draft = createDraft();
		expect(draft.run("source")).toBe(0);
		expect(draft.run("sign", scenario)).toBe(0);
		expect(draft.saved()).toBe(true);
		expect(draft.pending()).toBe(false);
		expect(draft.run("source")).not.toBe(0);
	});
}

for (const scenario of ["missing", "unavailable", "reserve_failed"]) {
	test(`申請前の失敗は再試行できる (${scenario})`, () => {
		using draft = createDraft();
		expect(draft.run("source")).toBe(0);
		expect(draft.run("sign", scenario)).not.toBe(0);
		expect(draft.attempts()).toBe("");
		expect(draft.pending()).toBe(false);
		expect(draft.run("source")).toBe(0);
	});
}

test("手動で添付された XPI は自動公開しない", () => {
	using draft = createDraft("draft/extbox-0.1.0.xpi");
	expect(draft.run("source")).not.toBe(0);
});

test("署名やソース提出の成否が不明なら再申請を止める", () => {
	using draft = createDraft();
	expect(draft.run("source")).toBe(0);
	expect(draft.run("sign", "sign_failed")).not.toBe(0);
	expect(draft.saved()).toBe(false);
	expect(draft.pending()).toBe(true);

	expect(draft.run("source")).not.toBe(0);
	expect(draft.attempts()).toBe("upload\n");
});

for (const scenario of [
	"no_xpi",
	"multiple",
	"changed",
	"extra",
	"missing_file",
	"unknown_meta",
	"partial_cose",
	"empty_signature",
	"find_failed",
	"unzip_failed",
]) {
	test(`XPI を照合できなければ保存せず申請中のままにする (${scenario})`, () => {
		using draft = createDraft();
		expect(draft.run("source")).toBe(0);
		expect(draft.run("sign", scenario)).not.toBe(0);
		expect(draft.saved()).toBe(false);
		expect(draft.pending()).toBe(true);
		expect(draft.attempts()).toBe("upload\n");
	});
}

test("添付の途中で失敗した場合も再申請を止める", () => {
	using draft = createDraft();
	expect(draft.run("source")).toBe(0);
	expect(draft.run("sign", "save_failed")).not.toBe(0);
	expect(draft.pending()).toBe(true);
	expect(draft.run("source")).not.toBe(0);
});
