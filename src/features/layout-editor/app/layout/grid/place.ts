import type { GridRule } from "./rule";

type Options = Pick<GridRule, "count" | "mode" | "gap"> & {
	first?: number;
	starts?: number[];
};
interface Slot {
	size: number;
	full?: boolean;
	previous?: number;
}

export function place(
	items: Slot[],
	{ count, mode, gap, first = 0, starts }: Options,
) {
	const ends = starts ?? Array<number>(count).fill(0);
	const row = { next: first };

	return items.map(({ size, full, previous }) => {
		if (full) {
			const offset = Math.max(...ends);
			ends.fill(offset + size + gap);
			row.next = 0;

			return { track: 0, offset };
		}

		const track =
			mode === "grid"
				? row.next
				: (previous ?? ends.indexOf(Math.min(...ends)));

		if (mode === "grid" && !track) {
			ends.fill(Math.max(...ends));
		}

		const offset = ends[track];
		ends[track] = offset + size + gap;
		row.next = (track + 1) % count;

		return { track, offset };
	});
}
