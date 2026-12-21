import { expect, test } from "bun:test";
import type { Layout } from "../../canvas";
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
	const view: {
		layout: Layout<typeof node>;
		apply: (next: Layout<typeof node>) => void;
	} = {
		layout: new Map(),
		apply(next: Layout<typeof node>) {
			this.layout = next;
		},
	};
	const previous = view.layout;
	const proposed = new Map([[node, { box: { x: -650, width: 500 } }]]);
	const next = align({
		view,
		layout: proposed,
		targets: new Map([[node, { x: 0, y: 10, width: 500, height: 400 }]]),
	});
	expect(next.get(node)).toEqual({ box: { x: -500, y: 0, width: 500 } });
	expect(view.layout).toBe(previous);
});
