import { expect, test } from "bun:test";
import { align } from "./align";
import type { Layout } from "./canvas";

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
	const proposed = new Map([[node, { x: -650, width: 500 }]]);
	const next = align({
		view,
		layout: proposed,
		targets: new Map([[node, { x: 0, y: 10, width: 500, height: 400 }]]),
	});
	expect(next.get(node)).toEqual({ x: -500, y: 0, width: 500 });
	expect(view.layout).toBe(previous);
});

test("動画列の移動を二重に加算せず、子のコメント欄を左端に合わせる", () => {
	const bounds = { x: 200, y: 0, width: 500, height: 400 };
	const parent = { getBoundingClientRect: () => bounds };
	const item = { getBoundingClientRect: () => ({ ...bounds, x: 120 }) };
	const layout: Layout<typeof parent> = new Map();
	const view = {
		layout,
		apply(next: Layout<typeof parent>) {
			this.layout = next;
		},
	};

	const destination = { ...bounds, x: 20 };
	const targets = new Map([
		[parent, { ...bounds, x: 300 }],
		[item, destination],
	]);
	const next = align({
		view,
		layout,
		targets,
		parentOf: new Map([[item, parent]]),
	});

	const finalX =
		item.getBoundingClientRect().x +
		(next.get(parent)?.x ?? 0) +
		(next.get(item)?.x ?? 0);
	expect(finalX).toBe(destination.x);
});
