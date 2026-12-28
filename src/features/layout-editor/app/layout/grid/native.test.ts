import { expect, test } from "bun:test";
import { sequence } from "./sequence";

const count = 3;
const size = 180;
const gap = 10;
const length = 120;

const height = 820;
const bottom = length * size;
const stride = size + gap;
const extent = (length / count) * stride - gap;

const items = Array.from({ length }, (_value, index) => ({
	node: {},
	size,
	y: index * size,
	full: false,
}));

for (const mode of ["grid", "masonry"] as const) {
	test(`${mode}で未取得の領域を見積もり、項目の差し替えで表示位置を変えない`, () => {
		const rule = {
			mode,
			count,
			gap,
			direction: "vertical",
			selector: "article",
		} as const;
		const run = sequence();
		const options = { rule, height, bottom, native: true };
		const batch = 24;
		const first = run(items.slice(0, batch), { ...options, top: 0 });

		expect(first.extent).toBeCloseTo(extent);
		const next = run(items.slice(1, batch + 1), { ...options, top: stride });
		expect(next.positions.slice(0, -1)).toEqual(first.positions.slice(1));

		const last = run(items.slice(-batch), { ...options, top: extent - height });
		expect(last.positions.at(-1)?.offset).toBeCloseTo(extent - size);
	});
}
