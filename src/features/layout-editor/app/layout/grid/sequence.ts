import { motion } from "./motion";
import { place } from "./place";
import type { GridRule } from "./rule";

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

interface View {
	rule: GridRule;
	top: number;
	height: number;
	bottom?: number;
}

function stagger(
	prior: (Position | undefined)[],
	{ count, items, gap }: { count: number; items: Item[]; gap: number },
) {
	const starts = Array.from(
		{ length: count },
		(_value, track) => prior.find((slot) => slot?.track === track)?.offset,
	);
	const anchor = prior.findIndex(Boolean);

	if (
		starts.includes(undefined) ||
		items.slice(0, anchor).some((item) => item.full)
	) {
		return;
	}

	// 上へ戻るときは既存の列の先頭から逆向きに積む。
	const tops = starts.map((value) => value ?? 0);

	for (const [index, item] of Array.from(
		items.slice(0, anchor).entries(),
	).reverse()) {
		const track = tops.indexOf(Math.max(...tops));
		tops[track] -= item.size + gap;
		prior[index] = { track, offset: tops[track] };
	}

	const top = Math.min(...tops);

	return tops.map((value) => value - top);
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
	{ rule, prior }: { rule: GridRule; prior: (Position | undefined)[] },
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
	const stable = prior.findIndex(
		(match, position) => match && position >= rule.count + index,
	);
	const reference = rule.mode === "grid" && stable >= 0 ? stable : index;
	const saved = prior[reference];

	const range = {
		start: items[0].y,
		end: items[last].y + items[last].size,
		span,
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

	return { last, record };
}

export function sequence() {
	const { last, record } = movement();
	const windowCache = {
		count: 0,
		byNode: new Map<object, Position>(),
		byLine: new Map<number, Position>(),
	};

	return (items: Item[], view: View) => {
		const { rule, top } = view;
		const used = new Set<Position>();
		const prior = items.map(({ node, y, full }) => {
			if (full || windowCache.count !== rule.count || top <= 0) {
				return undefined;
			}

			const match = windowCache.byLine.get(y) ?? windowCache.byNode.get(node);

			if (match && !used.has(match)) {
				used.add(match);

				return match;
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
				windowCache.byNode.set(item.node, position);
				windowCache.byLine.set(item.y, position);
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
