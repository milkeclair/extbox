import type { Box } from "@web/geometry/snapshot";
import { tileLeaves } from "../flow/arrange";
import { type Branch, compose } from "../flow/compose";
import type { Region } from "./plan";

export interface Tracks {
	axis: "row" | "column";
	group: (
		cells: HTMLElement[],
		read: (node: HTMLElement) => Box,
	) => { items: HTMLElement[] }[];
}

// 共通の領域にあるセルを一度行・列にまとめ、入れ替え後にセルの番号へ戻す。
function group(
	items: HTMLElement[],
	{ nodes, boxOf }: Pick<Region, "nodes" | "boxOf">,
) {
	const cells = items.map((item) => ({
		tile: nodes.indexOf(item),
		box: boxOf(item),
	}));

	return cells.length === 1 ? cells[0] : compose(cells);
}

export function collect(ctx: Region, tracks: Tracks) {
	const cells = tileLeaves(ctx.tree.tile).map((index) => ctx.nodes[index]);
	const groups = tracks.group(cells, ctx.boxOf);

	if (groups.length < 2) {
		return;
	}

	const lines: Branch[] = [];

	for (const line of groups) {
		const branch = group(line.items, ctx);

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
