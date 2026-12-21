import { tileLeaves } from "../../geometry/flow/arrange";
import { type Branch, compose } from "../../geometry/flow/compose";
import type { Region } from "./plan";

export interface Tracks {
	axis: "row" | "column";
	group: (cells: HTMLElement[]) => { items: HTMLElement[] }[];
}

// 共通の領域にあるセルを一度行・列にまとめ、入れ替え後にセルの番号へ戻す。
function group(items: HTMLElement[], nodes: HTMLElement[]) {
	const cells = items.map((item) => ({
		tile: nodes.indexOf(item),
		box: item.getBoundingClientRect(),
	}));

	return cells.length === 1 ? cells[0] : compose(cells);
}

export function collect(ctx: Region, tracks: Tracks) {
	const cells = tileLeaves(ctx.tile).map((index) => ctx.nodes[index]);
	const groups = tracks.group(cells);

	if (groups.length < 2) {
		return;
	}

	const lines: Branch[] = [];

	for (const line of groups) {
		const branch = group(line.items, ctx.nodes);

		if (!branch) {
			return;
		}

		lines.push(branch);
	}

	const root = compose(lines.map(({ box }, tile) => ({ tile, box })));
	const selected = groups.flatMap((line, index) =>
		line.items.some((item) => ctx.items.includes(item)) ? [index] : [],
	);

	if (root && selected.length) {
		return { groups, lines, root, selected };
	}
}
