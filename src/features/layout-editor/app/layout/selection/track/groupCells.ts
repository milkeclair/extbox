import type { Mode } from "../../../editor/ui/mode";
import { measureTrack } from "./measure";

// Grid や折り返す Flex では同じ行・列に複数の子が並ぶ。DOM 順ではなく表示位置でまとめる。
export function groupCells(cells: HTMLElement[], axis: Mode) {
	const start = axis === "column" ? "x" : "y";
	const length = axis === "column" ? "width" : "height";
	const lines = Map.groupBy(cells, (item) => {
		const box = item.getBoundingClientRect();

		return [Math.round(box[start]), Math.round(box[length])].join("/");
	});

	return [...lines.values()]
		.map(measureTrack)
		.sort((first, second) => first.box[start] - second.box[start]);
}
