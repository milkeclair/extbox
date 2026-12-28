interface Slot {
	visible: boolean;
	track: number;
	offset: number;
}

interface Layout {
	count: number;
	items: { size: number; full: boolean }[];
	gap: number;
}

function origins(prior: (Slot | undefined)[], { count, items, gap }: Layout) {
	const starts = Array<number | undefined>(count).fill(undefined);
	const heights = Array<number>(count).fill(0);

	const anchored = new Set<number>();

	// 画面より上で伸びた分を同じ列の先頭に逃がす。
	for (const [index, slot] of prior.entries()) {
		if (items[index].full) {
			break;
		}

		if (!slot || anchored.has(slot.track)) {
			continue;
		}

		const { track, offset } = slot;
		starts[track] = offset - heights[track];
		heights[track] += items[index].size + gap;

		if (slot.visible) {
			anchored.add(track);
		}
	}

	return starts;
}

export function stagger(prior: (Slot | undefined)[], layout: Layout) {
	const { items, gap } = layout;
	const starts = origins(prior, layout);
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
		prior[index] = { track, offset: tops[track], visible: false };
	}

	const top = Math.min(...tops);

	return tops.map((value) => value - top);
}
