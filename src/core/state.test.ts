import { expect, test } from "bun:test";
import { clean } from "../features/clean-url/feature";
import { defaults, parse } from "./storage/sync";

test("同期設定を復元する", () => expect(parse(defaults())).toEqual(defaults()));
test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }])
		expect(() => parse(value)).toThrow();
});
test("計測値だけを除外しエンコードと重複を維持する", () =>
	expect(
		clean("https://example.com/?a=1%20b&utm_source=test&a=2&gclid=x#part"),
	).toBe("https://example.com/?a=1%20b&a=2#part"));
test("フラグメント削除", () =>
	expect(clean("https://example.com/#part", true)).toBe(
		"https://example.com/",
	));
test("Web 以外の URL を拒否する", () =>
	expect(() => clean("file:///tmp")).toThrow());
