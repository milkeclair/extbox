import { expand } from "../flow/expand";
import { collect, type Tracks } from "../regions/collect";
import type { Region } from "../regions/plan";
import { move, type Position } from "./move";

export function trackDrop(
	ctx: Region,
	{ tracks, node }: { tracks: Tracks; node: HTMLElement },
) {
	const result = collect(ctx, tracks);

	if (!result) {
		return;
	}

	const { groups, lines, root, selected } = result;
	const source = selected[0];
	const index = groups.findIndex((line) => line.items.includes(node));

	if (index < 0 || selected.includes(index)) {
		return;
	}

	function place(position: Position) {
		const next = move(root.tile, { source, selected, target: index, position });

		if (next !== undefined) {
			return expand(next, lines);
		}
	}

	return { box: lines[index].box, place };
}
