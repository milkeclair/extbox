import { expect, test } from "bun:test";
import { history } from "../../history";
import { resizeBox } from "../resize/edge";
import { snapshot } from "./snapshot";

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
test("戻した後の新規操作でやり直し履歴を破棄する", () => {
	const first = new Map();
	const edits = history(first);
	edits.commit(new Map());
	edits.undo();
	expect(edits.current).toBe(first);
	expect(edits.available.redo).toBe(true);
	edits.commit(new Map());
	expect(edits.available.redo).toBe(false);
});

test("DOMRect の継承プロパティもコピーする", () => {
	const box = snapshot(Object.create(left));
	expect(box).toEqual(left);
});
