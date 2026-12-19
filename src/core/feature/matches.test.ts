import { expect, test } from "bun:test";
import { matchesSite } from "./matches";

test("対象ホストの境界とパスを確認する", () => {
	const patterns = ["https://*.example.com/projects/*"];
	expect(matchesSite(patterns, "https://example.com/projects/a")).toBe(true);
	expect(matchesSite(patterns, "https://a.example.com/projects/b")).toBe(true);
	expect(matchesSite(patterns, "https://fakeexample.com/projects/b")).toBe(
		false,
	);
	expect(matchesSite(patterns, "https://example.com/other")).toBe(false);
});

test("対象サイトの指定がない機能は URL の取得前でも表示する", () => {
	expect(matchesSite(undefined)).toBe(true);
	expect(matchesSite(["https://*/*"])).toBe(false);
});

test("パスの記号は文字として扱い、クエリを含めて判定する", () => {
	const patterns = ["*://example.com/a.b?q=*"];
	expect(matchesSite(patterns, "http://example.com/a.b?q=1")).toBe(true);
	expect(matchesSite(patterns, "https://example.com/axb?q=1")).toBe(false);
	expect(matchesSite(patterns, "https://example.com/a.b")).toBe(false);
});
