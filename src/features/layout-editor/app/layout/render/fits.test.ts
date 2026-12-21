import { expect, test } from "bun:test";
import { fits } from "./fits";

test("横幅の変更で本文が折り返すとき、自動の高さだけは実測に任せる", () => {
	const target = { x: 12, y: 36, width: 430, height: 320 };
	const actual = { ...target, height: 296 };
	const size = { width: target.width };

	expect(fits(actual, { target, size })).toBe(true);
	expect(fits(actual, { target, size: target })).toBe(false);
	expect(fits({ ...actual, width: 400 }, { target, size })).toBe(false);
});
