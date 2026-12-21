import { boxBounds } from "../../geometry/bounds";
import type { Box } from "../../geometry/snapshot";
import type { Axis, Tile } from "./arrange";

export interface Branch {
	tile: Tile;
	box: Box;
}

function strip(branches: Branch[], axis: Axis): Branch | undefined {
	const start = axis === "width" ? "x" : "y";
	const ordered = branches.toSorted(
		(first, second) => first.box[start] - second.box[start],
	);
	const fits = ordered.every(({ box }, index) => {
		const previous = ordered[index - 1]?.box;

		return !previous || previous[start] + previous[axis] <= box[start] + 1;
	});

	if (!fits) {
		return;
	}

	const box = boxBounds(ordered.map((child) => child.box));
	const total = ordered.reduce((sum, child) => sum + child.box[axis], 0);
	const gap = Math.max(0, (box[axis] - total) / (ordered.length - 1));
	const parts = ordered.map((child) => ({
		tile: child.tile,
		weight: child.box[axis],
		// 短い列を隣の列の高さまで引き伸ばすと、交換対象外の下段まで動く。
		heightRatio:
			axis === "width" && child.box.height < box.height
				? child.box.height / box.height
				: undefined,
	}));

	return { box, tile: { axis, gap, parts } };
}

// グリッドを斜めに横切る交換では、間にあるセルも行ごとに扱う。
export function compose(branches: Branch[]): Branch | undefined {
	const straight = strip(branches, "width") ?? strip(branches, "height");

	if (straight) {
		return straight;
	}

	const rows = Map.groupBy(branches, (child) => Math.round(child.box.y));
	const groups = [...rows.values()].map((row) =>
		row.length === 1 ? row[0] : strip(row, "width"),
	);
	const lines = groups.filter((branch) => branch !== undefined);

	if (lines.length === rows.size && lines.length > 1) {
		return strip(lines, "height");
	}
}
