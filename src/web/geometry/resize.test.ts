import { expect, test } from "bun:test";
import { resizeBox } from "./resize";

const left = { x: 8, y: 40, width: 320, height: 600 };

test("左端からの伸縮は右端を保ち、縦横比を固定できる", () => {
	const expectedHeight = 900;
	const box = resizeBox({
		box: left,
		edge: "w",
		delta: { dx: -160, dy: 0 },
		keepRatio: true,
	});
	expect(box.x + box.width).toBe(left.x + left.width);
	expect(box.height).toBe(expectedHeight);
});

test("比率を維持して幅を縮めても高さの下限を保つ", () => {
	const result = resizeBox({
		box: { x: 0, y: 0, width: 600, height: 100 },
		edge: "e",
		delta: { dx: -550, dy: 0 },
		keepRatio: true,
	});
	expect(result).toEqual({ x: 0, y: 0, width: 360, height: 60 });
});
