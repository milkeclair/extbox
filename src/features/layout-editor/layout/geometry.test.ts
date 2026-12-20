import { expect, test } from "bun:test";
import { geometry } from "./geometry";
import { history } from "./history";

const left = { x: 8, y: 40, width: 320, height: 600 };
const right = { x: 344, y: 40, width: 900, height: 600 };
test("左右で幅が違っても外端と間隔を維持し、再度の交換で元に戻る", () => {
	const [moved, other] = geometry.swap(left, right);
	expect(moved.x + moved.width).toBe(right.x + right.width);
	expect(other.x).toBe(8);
	expect(geometry.swap(moved, other)).toEqual([left, right]);
});
test("中央は交換、端なら2分割する", () => {
	expect(geometry.zone({ box: right, x: 700, y: 340 })).toBe("swap");
	expect(geometry.zone({ box: right, x: 348, y: 340 })).toBe("left");
	const [moved, other] = geometry.split({
		source: left,
		target: right,
		edge: "right",
	});
	expect(other.x).toBe(left.x);
	expect(moved.x + moved.width).toBe(right.x + right.width);
	expect(
		geometry.split({ source: left, target: right, edge: "top" })[0].height,
	).toBe(296);
});
test("左端からの伸縮は右端を保ち、縦横比を固定できる", () => {
	const box = geometry.resize({
		box: left,
		edge: "w",
		delta: { dx: -160, dy: 0 },
		keepRatio: true,
	});
	expect(box.x + box.width).toBe(328);
	expect(box.height).toBe(900);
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

test("画面より縦に長いカラムでも見えている中央で交換できる", () => {
	const tall = { ...right, height: 9000 };
	expect(
		geometry.zone({ box: tall, x: 700, y: 340, viewportHeight: 700 }),
	).toBe("swap");
	expect(
		geometry.zone({
			box: { ...tall, y: -3000 },
			x: 700,
			y: 680,
			viewportHeight: 700,
		}),
	).toBe("bottom");
});

test("左への配置では親カラムの移動量も子の位置から差し引く", () => {
	const parent = { ...right, x: 8 };
	const sidebar = { ...left, x: 924 };
	const { column, target } = geometry.docked({
		parent,
		side: sidebar,
		isLeft: true,
		height: 500,
	});
	expect(column.x).toBe(344);
	expect(target.x + column.x - parent.x).toBe(16);
	expect(target.width).toBe(304);
	expect(
		geometry.docked({ parent, side: sidebar, isLeft: false, height: 500 })
			.target.x,
	).toBe(932);
});
