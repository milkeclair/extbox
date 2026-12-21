import { expect, test } from "bun:test";
import { type Strip, tileLeaves } from "../../../geometry/flow/arrange";
import { compose } from "../../../geometry/flow/compose";
import { rectangles } from "../../../geometry/flow/rectangles";
import { resize } from "../resize/resize";
import { move, type Position } from "./move";
import { position } from "./position";

const row: Strip = {
	axis: "width",
	gap: 20,
	parts: [
		{ tile: 0, weight: 180 },
		{ tile: 1, weight: 500 },
		{ tile: 2, weight: 340 },
	],
};
const area = { x: 0, y: 0, width: 1060, height: 600 };

test("中央の交換は間の列の幅と両側の余白を維持する", () => {
	const swapped = move(row, { source: 0, target: 2, position: "center" });

	if (swapped === undefined) {
		throw Error("交換できません");
	}

	expect(rectangles(swapped, area)).toEqual([
		[2, { ...area, width: 340 }],
		[1, { ...area, x: 360, width: 500 }],
		[0, { ...area, x: 880, width: 180 }],
	]);
	expect(move(swapped, { source: 0, target: 2, position: "center" })).toEqual(
		row,
	);
});

const locations: [Position, { x: number; y: number }][] = [
	["left", { x: 12, y: 240 }],
	["right", { x: 1050, y: 240 }],
	["top", { x: 460, y: 20 }],
	["bottom", { x: 460, y: 580 }],
	["center", { x: 530, y: 300 }],
];

for (const [expected, point] of locations) {
	test(`ドロップ位置 ${expected}`, () => {
		expect(position(area, point)).toBe(expected);
	});
}

test("下段を隣の列の上に挿入すると元の上段が全高に広がり、境界の移動後も重ならない", () => {
	const tree: Strip = {
		axis: "width",
		gap: 20,
		parts: [
			{
				tile: {
					axis: "height",
					gap: 0,
					parts: [
						{ tile: 0, weight: 1 },
						{ tile: 1, weight: 1 },
					],
				},
				weight: 700,
			},
			{ tile: 2, weight: 340 },
		],
	};
	const next = move(tree, { source: 1, target: 2, position: "top" });

	if (next === undefined) {
		throw Error("挿入できません");
	}

	const changed = resize(next, {
		index: 1,
		area,
		edge: "sw",
		delta: { dx: -50, dy: 30 },
	});
	expect(rectangles(changed, area)).toEqual([
		[0, { ...area, width: 650 }],
		[1, { x: 670, y: 0, width: 390, height: 326 }],
		[2, { x: 670, y: 334, width: 390, height: 266 }],
	]);
});

test("複数選択した要素をまとめて右へ移動する", () => {
	const next = move(row, {
		source: 0,
		selected: [0, 1],
		target: 2,
		position: "right",
	});

	if (next === undefined) {
		throw Error("グループを移動できません");
	}

	expect(tileLeaves(next)).toEqual([2, 0, 1]);
});

test("グリッドの対角を交換しても残る2セルの領域は維持する", () => {
	const boxes = [
		{ x: 0, y: 0, width: 300, height: 250 },
		{ x: 320, y: 0, width: 300, height: 250 },
		{ x: 0, y: 270, width: 300, height: 250 },
		{ x: 320, y: 270, width: 300, height: 250 },
	];
	const root = compose(boxes.map((box, tile) => ({ box, tile })));

	if (!root) {
		throw Error("行列に分けられません");
	}

	const next = move(root.tile, { source: 1, target: 2, position: "center" });

	if (next === undefined) {
		throw Error("交換できません");
	}

	const bottomRight = 3;
	expect(rectangles(next, root.box)).toEqual([
		[0, boxes[0]],
		[2, boxes[1]],
		[1, boxes[2]],
		[bottomRight, boxes[bottomRight]],
	]);
});

test("同じ行の端へ移動するときは元の幅と列間隔を保つ", () => {
	const next = move(row, { source: 2, target: 0, position: "left" });
	expect(next).toEqual({
		...row,
		parts: [row.parts[2], row.parts[0], row.parts[1]],
	});
});

test("狭い配置でも左へ引いた境界が右に飛ばない", () => {
	const narrow = { ...area, width: 88 };
	const pair: Strip = {
		axis: "width",
		gap: 8,
		parts: [
			{ tile: 0, weight: 1 },
			{ tile: 1, weight: 1 },
		],
	};
	const next = resize(pair, {
		index: 0,
		area: narrow,
		edge: "e",
		delta: { dx: -5, dy: 0 },
	});
	expect(rectangles(next, narrow)).toEqual([
		[0, { ...narrow, width: 35 }],
		[1, { ...narrow, x: 43, width: 45 }],
	]);
});
