import { expect, test } from "bun:test";
import { sharedSpan } from "./sharedSpan";

test("列内の小さなカードより、画面内で長く並ぶ列を優先する", () => {
	const viewport = { axis: "column", limit: 800 } as const;
	const card = { x: 780, y: 0, width: 170, height: 180 };
	const column = { x: 780, y: -200, width: 340, height: 1600 };

	const cards = sharedSpan({
		...viewport,
		current: card,
		other: { ...card, x: 950 },
	});
	const columns = sharedSpan({
		...viewport,
		current: column,
		other: { ...column, x: 0, width: 760 },
	});

	expect(columns).toBe(viewport.limit);
	expect(columns).toBeGreaterThan(cards);
});

test("行は横に重なる範囲を使い、斜めに離れた要素を除く", () => {
	const current = { x: 0, y: 0, width: 960, height: 72 };
	const row = { axis: "row", limit: 1200, current } as const;
	const other = { ...current, y: 92, height: 410 };

	expect(sharedSpan({ ...row, other })).toBe(current.width);
	expect(sharedSpan({ ...row, other: { ...other, x: 980 } })).toBe(0);
});
