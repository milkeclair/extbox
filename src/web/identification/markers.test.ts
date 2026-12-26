import { expect, test } from "bun:test";
import { markers } from "./markers";

function hints(attributes: Record<string, string>) {
	return [
		...markers({ getAttribute: (name) => attributes[name] ?? null }, "/"),
	];
}

test("同じメニューのクエリやフラグメント違いは保存先を区別しない", () => {
	const path = hints({ href: "/feed/history" });
	expect(path.join("")).toContain('[href="/feed/history"]');
	expect(hints({ href: "/feed/history?key=private#entry" })).toEqual(path);
	expect(hints({ href: "/feed/history#other" })).toEqual(path);
});

test("外部リンクや識別番号を含むリンクではラベルやタイトルを使う", () => {
	expect(hints({ href: "//other.example/menu", title: "設定" })).toEqual([
		'[title="設定"]',
	]);
	expect(hints({ href: "/item/123456", "aria-label": "履歴" })).toEqual([
		'[aria-label="履歴"]',
	]);
});

test("パス由来の表示名とリンクを除き、共通の操作名を残す", () => {
	const values: Record<string, string> = {
		href: "/booklet/edit",
		"aria-label": "Bookletを開く",
		title: "編集",
	};

	expect([
		...markers({ getAttribute: (key) => values[key] ?? null }, "/%40BOOKlet"),
	]).toEqual(['[title="編集"]']);
});
