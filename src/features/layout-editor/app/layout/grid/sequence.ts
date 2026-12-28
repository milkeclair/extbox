import { motion } from "./motion";
import { place } from "./place";
import type { GridRule } from "./rule";
import { stagger } from "./stagger";

interface Item {
	node: object;
	y: number;
	full: boolean;
	size: number;
}

interface Position {
	track: number;
	offset: number;
}

interface Saved extends Position {
	size: number;
}

interface View {
	rule: GridRule;
	top: number;
	height: number;
	bottom?: number;
}

function packed(
	items: Item[],
	{ slots, rule }: { slots: Position[]; rule: GridRule },
) {
	const { gap, count } = rule;

	if (rule.mode === "masonry") {
		return items.reduce((sum, item) => sum + item.size + gap, 0) / count;
	}

	// 先頭と末尾の欠けた行は、項目が外れるだけで高さが変わる。
	const rows = slots.filter((slot) => slot.track === 0);
	const last = rows.length - 1;

	if (last > 0) {
		return (
			(((rows[last].offset - rows[0].offset) / last) * items.length) / count
		);
	}

	return Math.max(...items.map((item) => item.size)) + gap;
}

function align(
	items: Item[],
	{
		rule,
		prior,
	}: {
		rule: GridRule;
		prior: ((Position & { visible: boolean }) | undefined)[];
	},
) {
	const index = prior.findIndex(Boolean);
	const anchor = prior[index];
	const first =
		anchor && !items.slice(0, index).some((item) => item.full)
			? (anchor.track - (index % rule.count) + rule.count) % rule.count
			: 0;
	const starts =
		rule.mode === "masonry"
			? stagger(prior, { count: rule.count, gap: rule.gap, items })
			: undefined;

	// 一覧の先頭に戻るまでは、各列の最初のカードが画面上端を覆うようにする。
	const inset = starts && items[0].y > 0 ? Math.max(...starts) : 0;
	const entries = items.map(({ size, full }, position) => ({
		size,
		full,
		previous: prior[position]?.track,
	}));
	const slots = place(entries, { ...rule, first, starts });

	const last = items.length - 1;
	const span = Math.max(
		...slots.map((slot, index) => slot.offset + items[index].size),
	);
	const stable = prior.findIndex((match) => match?.visible);
	const reference = stable >= 0 ? stable : index;
	const saved = prior[reference];

	const range = {
		start: items[0].y,
		end: items[last].y + items[last].size,
		span,
		inset,
		packed: packed(items, { slots, rule }),
	};

	return {
		slots,
		range,
		shift: saved && saved.offset - slots[reference].offset,
	};
}

function movement() {
	const last = { top: 0, moved: 0 };

	function record(top: number, moved: number) {
		last.top = top;
		last.moved = moved;

		return moved;
	}

	// 上に戻るときは、上端から一部だけ見えている項目も基準にする。
	function reference(item: Saved, top: number) {
		const edge = top < last.top ? item.offset + item.size : item.offset;

		return {
			track: item.track,
			offset: item.offset,
			visible: edge >= last.top - last.moved,
		};
	}

	return { last, record, reference };
}

export function sequence() {
	const { last, record, reference } = movement();
	const windowCache = {
		count: 0,
		byNode: new Map<object, Saved>(),
		byLine: new Map<number, Saved>(),
	};

	return (items: Item[], view: View) => {
		const { rule, top } = view;
		const used = new Set<Position>();
		const prior = items.map(({ node, y, full }) => {
			if (full || windowCache.count !== rule.count || top <= 0) {
				return undefined;
			}

			const match = windowCache.byNode.get(node) ?? windowCache.byLine.get(y);

			if (match && !used.has(match)) {
				used.add(match);

				return reference(match, top);
			}

			return undefined;
		});

		const { slots, range, shift } = align(items, { rule, prior });
		const scroll = motion(range, {
			top: shift === undefined ? top : last.top,
			shift: shift === undefined ? undefined : shift + last.moved,
			bottom: view.bottom,
		});
		const start = scroll(top, view.height);

		windowCache.byNode.clear();
		windowCache.byLine.clear();
		windowCache.count = rule.count;
		record(top, 0);

		const positions = slots.map(({ track, offset }, index) => {
			const item = items[index];
			const position = { track, offset: offset + start };

			if (!item.full) {
				const saved = { ...position, size: item.size };
				windowCache.byNode.set(item.node, saved);
				windowCache.byLine.set(item.y, saved);
			}

			return position;
		});

		return {
			positions,
			// 遅れて届いた項目の高さで、移動済みの距離まで計算し直さない。
			delta: (next: number, height: number) =>
				record(next, scroll(next, height) - start),
		};
	};
}
