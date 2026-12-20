import { expect, test } from "bun:test";
import { between } from "./between";
import { geometry } from "./geometry";

test("3列の両端を入れ替えても中央の列の両側に同じ余白が残る", () => {
	const source = { x: 0, y: 0, width: 180, height: 680 };
	const middle = { ...source, x: 200, width: 500 };
	const target = { ...source, x: 720, width: 340 };
	const [right, left] = geometry.swap(source, target);
	const shifted = between({ source, target }, middle);

	const gap = 20;
	expect(shifted?.x).toBe(left.x + left.width + gap);
	expect((shifted?.x ?? 0) + middle.width + gap).toBe(right.x);
	expect(between({ source, target }, { ...middle, y: 700 })).toBeUndefined();
});

test("高さの違う行を下から上へ交換したときも間の行を移動する", () => {
	const target = { x: 0, y: 0, width: 300, height: 180 };
	const middle = { ...target, y: 200, height: 500 };
	const source = { ...target, y: 720, height: 340 };

	expect(between({ source, target }, middle)).toEqual({ ...middle, y: 360 });
});
