import { expect, test } from "bun:test";
import { geometry } from "./geometry";
import { history } from "./history";

const left = { x: 8, y: 40, width: 320, height: 600 };
const right = { x: 344, y: 40, width: 900, height: 600 };
test("左右で幅が違っても外端と間隔を維持し、再度の交換で元に戻る", () => {
	const [moved, other] = geometry.swap(left, right);
	expect(moved.x + moved.width).toBe(right.x + right.width);
	expect(other.x).toBe(left.x);
	expect(geometry.swap(moved, other)).toEqual([left, right]);
});
test("左端からの伸縮は右端を保ち、縦横比を固定できる", () => {
	const expectedHeight = 900;
	const box = geometry.resize({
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
	expect(edits.canRedo).toBe(true);
	edits.commit(new Map());
	expect(edits.canRedo).toBe(false);
});

test("DOMRect の継承プロパティも交換時に残す", () => {
	const box = geometry.snapshot(Object.create(left));
	expect(geometry.swap(box, right)[0]).toEqual({ ...left, x: 924 });
});

test("左に置くと動画が右へ移り、左右の幅を維持する", () => {
	const parent = { ...right, x: 8 };
	const sidebar = { ...left, x: 924 };
	const { column, target } = geometry.docked({
		parent,
		side: sidebar,
		isLeft: true,
		height: 500,
	});
	const expected = { columnX: 344, leftX: 16, width: 304, rightX: 932 };
	expect(column.x).toBe(expected.columnX);
	expect(target.x).toBe(expected.leftX);
	expect(target.width).toBe(expected.width);
	expect(
		geometry.docked({ parent, side: sidebar, isLeft: false, height: 500 })
			.target.x,
	).toBe(expected.rightX);
});

test("コメント欄を広げた分だけ動画を縮め、関連動画は高さを保って下に送る", () => {
	const parent = { ...right, x: 8 };
	const side = { ...left, x: 924 };
	const { column, target, suggestions } = geometry.docked({
		parent,
		side,
		height: 400,
		width: 380,
		isLeft: false,
	});

	expect(column.width).toBeLessThan(parent.width);
	expect(column.width + suggestions.width).toBe(parent.width + side.width);
	expect(column.x + column.width).toBeLessThanOrEqual(target.x);
	expect(suggestions.y).toBeGreaterThanOrEqual(target.y + target.height);
	expect(suggestions.height).toBe(side.height);
});
