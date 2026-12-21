import { expect, test } from "bun:test";

import { align } from "./align";

test("列幅を変更して隣の列の開始位置がずれても、指定した左端へ合わせる", () => {
	const node = {
		getBoundingClientRect: () => ({
			x: -150,
			y: 10,
			width: 500,
			height: 400,
		}),
	};
	const proposed = new Map([[node, { box: { x: -650, width: 500 } }]]);
	const next = align(
		proposed,
		new Map([[node, { x: 0, y: 10, width: 500, height: 400 }]]),
	);
	expect(next.get(node)).toEqual({ box: { x: -500, y: 0, width: 500 } });
	expect(proposed.get(node)).toEqual({ box: { x: -650, width: 500 } });
});
