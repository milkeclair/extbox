import { expect, test } from "bun:test";
import { matchesScope } from "./scope";

test("同じパスと任意の階層を区別し、記号はリテラルとして扱う", () => {
	expect(matchesScope("/watch", "/watch2")).toBe(false);
	expect(matchesScope("/*/*/pull/*", "/a/b/pull/17")).toBe(true);
	expect(matchesScope("/a.b/*", "/axb/z")).toBe(false);
	expect(matchesScope("/abc*bc", "/abc")).toBe(false);
});
