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

	return { slots, shift: anchor && anchor.offset - slots[index].offset };
}

function origin(
	{ top, height }: View,
	{
		items,
		slots,
		shift,
		delta,
	}: { items: Item[]; slots: Position[]; shift?: number; delta: number },
) {
	const start = items[0].y;
	const last = items.length - 1;
	const end = items[last].y + items[last].size;
	const span = Math.max(
		...slots.map((slot, index) => slot.offset + items[index].size),
	);
	const travel = end - start - height;

	if (travel <= 0 || span >= end - start) {
		return start;
	}

	const progress = Math.min(1, Math.max(0, (top - start) / travel));
	const target = start + progress * (end - start - span);

	if (
		shift === undefined ||
		span <= height ||
		progress === 0 ||
		progress === 1
	) {
		return target;
	}

	// 表示中の行を基準にし、描画範囲の上下に空白が出るときだけ補正する。
	const speed = (end - start - span) / travel;

	return Math.max(top + height - span, Math.min(top, shift + delta * speed));
}

export function sequence() {
	const windowCache = {
		count: 0,
		top: 0,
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
		const { slots, shift } = align(items, { rule, prior });
		const start = origin(view, {
			items,
			slots,
			shift,
			delta: top - windowCache.top,
		});
		windowCache.byNode.clear();
		windowCache.byLine.clear();
		windowCache.count = rule.count;
		windowCache.top = top;

		return slots.map(({ track, offset }, index) => {
			const item = items[index];
			const position = { track, offset: offset + start };

			if (!item.full) {
				windowCache.byNode.set(item.node, position);
				windowCache.byLine.set(item.y, position);
			}

			return position;
		});
	};
}
