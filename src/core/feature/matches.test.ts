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
