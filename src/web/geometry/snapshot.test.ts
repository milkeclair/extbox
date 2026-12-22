import { expect, test } from "bun:test";
import { snapshot } from "./snapshot";

const left = { x: 8, y: 40, width: 320, height: 600 };

test("DOMRect の継承プロパティもコピーする", () => {
	const box = snapshot(Object.create(left));
	expect(box).toEqual(left);
});
