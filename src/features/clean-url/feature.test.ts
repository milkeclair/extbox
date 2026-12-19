import { expect, test } from "bun:test";
import { clean } from "./feature";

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
