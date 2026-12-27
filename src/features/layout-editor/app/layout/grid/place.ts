import type { GridRule } from "./rule";

type Options = Pick<GridRule, "count" | "mode" | "gap">;
interface Slot {
	size: number;
	full?: boolean;
}

export function place(items: Slot[], { count, mode, gap }: Options) {
	const ends = Array<number>(count).fill(0);
	const row = { next: 0 };

	return items.map(({ size, full }) => {
		if (full) {
			const offset = Math.max(...ends);
			ends.fill(offset + size + gap);
			row.next = 0;

			return { track: 0, offset };
		}

		const track = mode === "grid" ? row.next : ends.indexOf(Math.min(...ends));

		if (mode === "grid" && !track) {
			ends.fill(Math.max(...ends));
		}

		const offset = ends[track];
		ends[track] = offset + size + gap;
		row.next = (track + 1) % count;

		return { track, offset };
	});
}
