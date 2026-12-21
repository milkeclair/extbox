import { boxBounds } from "@web/geometry/bounds";
import type { Box } from "@web/geometry/snapshot";
import type { Mode } from "../../../editor/ui/mode";

// Grid や折り返す Flex では同じ行・列に複数の子が並ぶ。DOM 順ではなく表示位置でまとめる。
export function groupCells(
	cells: HTMLElement[],
	{ axis, read }: { axis: Mode; read: (item: HTMLElement) => Box },
) {
	const start = axis === "column" ? "x" : "y";
	const length = axis === "column" ? "width" : "height";
	const lines = Map.groupBy(cells, (item) => {
		const box = read(item);

		return [Math.round(box[start]), Math.round(box[length])].join("/");
	});

	return [...lines.values()]
		.map((items) => ({ items, box: boxBounds(items.map(read)) }))
		.sort((first, second) => first.box[start] - second.box[start]);
}
