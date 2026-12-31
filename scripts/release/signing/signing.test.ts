import { expect, test } from "bun:test";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function installFixtures(file: (name: string) => string) {
	for (const cli of ["gh", "bunx", "git", "find", "unzip", "curl"]) {
		const target = file(`bin/${cli}`);
		fs.copyFileSync(join(import.meta.dir, "signing.test.sh"), target);
		const ownerOnly = 0o700;
		fs.chmodSync(target, ownerOnly);
	}
}

function checkLogs(logs: string, exposure: string) {
	expect(/private-output|fixture-(github|issuer|secret)/.test(logs)).toBe(
		false,
	);
	expect(fs.existsSync(exposure)).toBe(false);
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
				GH_TOKEN: script === "../amo/download.sh" ? "" : "fixture-github",
				...(script === "sign.sh" && {
					RUNNER_TEMP: cwd,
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

function mirror(cwd: string, scenario: string) {
	const download = invoke({ cwd, script: "../amo/download.sh", scenario });

	return (
		download ||
		invoke({
			cwd,
			script: "verify-and-upload.sh",
			scenario,
			args: ["signed"],
		})
	);
}

function createDraft(existing?: string) {
	const cwd = fs.mkdtempSync(join(tmpdir(), "extbox-signing-"));
	const file = (name: string) => join(cwd, name);

	const write = (name: string) => fs.writeFileSync(file(name), "fixture");

	for (const dir of ["draft", "dist/firefox", "bin"]) {
		fs.mkdirSync(file(dir), { recursive: true });
	}

	fs.writeFileSync(
		file("dist/firefox/manifest.json"),
		JSON.stringify({
			version: "0.1.0",
			browser_specific_settings: { gecko: { id: "sample@example.org" } },
		}),
	);
	write("dist/firefox/app.js");

	if (existing) {
		write(existing);
	}

	installFixtures(file);

	function run(step: "source" | "sign" | "mirror", scenario = "success") {
		if (step === "source") {
			return invoke({ cwd, script: "../source/archive.sh", scenario });
		}

		const status =
			step === "mirror" ? 0 : invoke({ cwd, script: "sign.sh", scenario });

		return status || mirror(cwd, scenario);
	}

	return {
		run,
		pending: () => fs.existsSync(file("draft/signing-pending.txt")),
		saved: () => fs.existsSync(file("draft/extbox-0.1.0.xpi")),
		attempts: () =>
			fs.existsSync(file("attempts"))
				? fs.readFileSync(file("attempts"), "utf8")
				: "",
		[Symbol.dispose]: () => fs.rmSync(cwd, { recursive: true, force: true }),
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
	"wrong_version",
	"wrong_hash",
	"wrong_channel",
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

test("審査中は公開を止め、承認後は再申請せずに取得する", () => {
	using draft = createDraft();
	expect(draft.run("source")).toBe(0);
	expect(draft.run("sign", "pending")).not.toBe(0);
	expect(draft.pending()).toBe(true);
	expect(draft.run("mirror")).toBe(0);
	expect(draft.saved()).toBe(true);
	expect(draft.attempts()).toBe("upload\n");
});

test("添付の途中で失敗した場合も再申請を止める", () => {
	using draft = createDraft();
	expect(draft.run("source")).toBe(0);
	expect(draft.run("sign", "save_failed")).not.toBe(0);
	expect(draft.pending()).toBe(true);
	expect(draft.run("source")).not.toBe(0);
});
