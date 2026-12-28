import { expect, test } from "bun:test";
import { sequence } from "./sequence";

const size = 140;
const items = Array.from({ length: 24 }, (_value, index) => ({
	node: {},
	size,
	y: index * size,
	full: false,
}));
const view = { top: 1200, height: 820 };
const common = {
	selector: "article",
	direction: "vertical",
	gap: 10,
	count: 3,
} as const;

for (const mode of ["grid", "masonry"] as const) {
	test(`${mode}は先頭が入れ替わっても一行分のスクロール速度を保つ`, () => {
		const arrange = sequence();
		const rule = { ...common, mode };
		const start = arrange(items, { ...view, top: 0, rule });
		const distance = size * rule.count;
		const row = size + rule.gap;

		const next = { ...view, top: distance, rule };
		const shifted = arrange(items.slice(1), next);
		const first = start.positions[1];

		expect(distance - start.delta(next.top, view.height)).toBeCloseTo(row);
		expect(shifted.positions[0].offset - first.offset).toBeCloseTo(
			distance - row,
		);
	});

	test(`${mode}は先頭の削除と再挿入で残った項目を動かさない`, () => {
		const arrange = sequence();
		const options = { ...view, rule: { ...common, mode } };
		const original = arrange(items, options).positions;
		const remaining = items.slice(1).map((item) => ({ ...item, node: {} }));

		expect(arrange(remaining, options).positions).toEqual(original.slice(1));
		expect(arrange(items, options).positions).toEqual(original);
	});

	test(`${mode}は幅が狭くなったら列の記録を破棄する`, () => {
		const arrange = sequence();
		const rule = { ...common, mode };
		arrange(items, { ...view, rule });
		const slots = arrange(items, {
			...view,
			rule: { ...rule, count: 1 },
		}).positions;

		expect(slots.every((slot) => slot.track === 0)).toBe(true);
	});
}

test("Masonryは高さの違う項目が先頭から消えても各列の位置を維持する", () => {
	const arrange = sequence();
	const options = { ...view, rule: { ...common, mode: "masonry" as const } };
	const difference = 40;
	const varied = items.map((item, index) => ({
		...item,
		size: size + (index % 2 ? difference : -difference),
		y: item.y - (index % 2) * difference,
	}));
	const original = arrange(varied, options).positions;

	expect(arrange(varied.slice(1), options).positions).toEqual(
		original.slice(1),
	);
});

test("一覧の末尾ではスクロールの終点で最後の行が収まる", () => {
	const arrange = sequence();
	const rule = { ...common, mode: "grid" as const };
	const bottom = items.length * size;
	const { positions, delta } = arrange(items, {
		...view,
		rule,
		top: 0,
		bottom,
	});

	const travel = bottom - view.height;
	const last = positions[positions.length - 1].offset + size;
	const distance = bottom - last;

	expect(delta(travel / 2, view.height)).toBeCloseTo(distance / 2);
	expect(delta(travel, view.height)).toBeCloseTo(distance);
});

test("先頭行の高いカードが消えても次の行は跳ねない", () => {
	const arrange = sequence();
	const rule = { ...common, mode: "grid" as const };
	const difference = 60;
	const varied = items.map((item, index) => ({
		...item,
		size: index === 0 ? size + difference : size,
		y: index === 0 ? 0 : item.y + difference,
	}));

	const options = { ...view, rule };
	const original = arrange(varied, options);
	const shifted = arrange(varied.slice(1), options);

	expect(shifted.positions[rule.count - 1]).toEqual(
		original.positions[rule.count],
	);
});

for (const mode of ["grid", "masonry"] as const) {
	test(`${mode}はスクロール停止後に末尾の高さが変わっても表示位置を保つ`, () => {
		const arrange = sequence();
		const rule = { ...common, mode, count: 2 };
		const start = arrange(items, { ...view, top: 0, rule });
		const moved = start.delta(view.top, view.height);
		const longer = [
			...items,
			{ node: {}, size: size * 2, y: size * items.length, full: false },
		];

		const updated = arrange(longer, { ...view, rule });

		expect(updated.positions[0].offset).toBeCloseTo(
			start.positions[0].offset + moved,
		);
	});
}

for (const mode of ["grid", "masonry"] as const) {
	test(`${mode}で画面外の項目が伸びても表示中のカードが逆行しない`, () => {
		const arrange = sequence();
		const rule = { ...common, mode, count: 2 };
		const step = 70;
		const original = arrange(items, { ...view, rule });
		const movement = original.delta(view.top + step, view.height);

		// 伸びた分だけ後続の座標が一つ隣の項目の旧座標と重なる。
		const changed = rule.count + 1;
		const taller = items.map((item, index) => ({
			...item,
			size: index === changed ? size * 2 : size,
			y: index > changed ? item.y + size : item.y,
		}));
		const updated = arrange(taller, {
			...view,
			rule,
			top: view.top + step * 2,
		});

		const firstVisible = items.length / 2;

		for (const index of [firstVisible, firstVisible + 1]) {
			const before = original.positions[index];
			const after = updated.positions[index];

			expect(after.track).toBe(before.track);
			expect(after.offset - before.offset - movement).toBeLessThan(step);
		}
	});
}
