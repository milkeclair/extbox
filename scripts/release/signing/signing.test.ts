import { expect, test } from "bun:test";
import { createDraft } from "./draft";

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
