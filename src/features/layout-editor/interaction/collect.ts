import { tileLeaves } from "../layout/flow/arrange";
import { type Branch, compose } from "../layout/flow/compose";
import { groupCells } from "../selection/groupCells";
import type { Mode } from "../selection/mode";

import type { Region } from "./plan";

// 共通の領域にあるセルを一度行・列にまとめ、入れ替え後にセルの番号へ戻す。
function group(items: HTMLElement[], nodes: HTMLElement[]) {
	const cells = items.map((item) => ({
		tile: nodes.indexOf(item),
		box: item.getBoundingClientRect(),
	}));

	return cells.length === 1 ? cells[0] : compose(cells);
}

export function collect(ctx: Region, axis: Mode) {
	const cells = tileLeaves(ctx.tile).map((index) => ctx.nodes[index]);
	const groups = groupCells(cells, axis);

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
