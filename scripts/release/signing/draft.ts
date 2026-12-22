import { expect } from "bun:test";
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
	for (const cli of ["gh", "bunx", "git", "find", "unzip", "curl"]) {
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

	if (download !== 0) {
		return download;
	}

	return invoke({
		cwd,
		script: "verify-and-upload.sh",
		scenario,
		args: ["signed"],
	});
}

export function createDraft(existing?: string) {
	const cwd = mkdtempSync(join(tmpdir(), "extbox-signing-"));
	const file = (name: string) => join(cwd, name);

	const write = (name: string) => writeFileSync(file(name), "fixture");

	for (const dir of ["draft", "dist", "bin"]) {
		mkdirSync(file(dir));
	}

	writeFileSync(
		file("dist/manifest.json"),
		JSON.stringify({
			version: "0.1.0",
			browser_specific_settings: { gecko: { id: "sample@example.org" } },
		}),
	);
	write("dist/app.js");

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

		if (status !== 0) {
			return status;
		}

		return mirror(cwd, scenario);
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
