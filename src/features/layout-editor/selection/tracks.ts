import { visible } from "../layout/flow/visible";
import { type Box, geometry } from "../layout/geometry";
import { sharedSpan } from "./sharedSpan";

type Mode = "column" | "row";
interface Track {
	items: HTMLElement[];
	box: Box;
}

function mode(host: HTMLElement) {
	const axis = host.dataset.axis;

	return axis === "column" || axis === "row" ? axis : undefined;
}

function measure(items: HTMLElement[]): Track {
	return {
		items,
		box: geometry.bounds(items.map((item) => item.getBoundingClientRect())),
	};
}

// Grid や折り返す Flex では同じ行・列に複数の子が並ぶ。DOM 順ではなく表示位置でまとめる。
function groups(parent: HTMLElement, axis: Mode) {
	return groupCells(visible(parent), axis);
}

function groupCells(cells: HTMLElement[], axis: Mode) {
	const start = axis === "column" ? "x" : "y";
	const length = axis === "column" ? "width" : "height";
	const lines = Map.groupBy(cells, (item) => {
		const box = item.getBoundingClientRect();

		return [Math.round(box[start]), Math.round(box[length])].join("/");
	});

	return [...lines.values()]
		.map(measure)
		.sort((first, second) => first.box[start] - second.box[start]);
}

function candidates(path: HTMLElement[], axis: Mode) {
	const limit = axis === "column" ? innerHeight : innerWidth;
	const matches: HTMLElement[] = [];
	const best = { index: -1, span: 0 };

	for (const node of path) {
		const parent = node.parentElement;

		if (!parent) {
			continue;
		}

		const lines = groups(parent, axis);
		const line = lines.find((entry) => entry.items.includes(node));

		if (!line) {
			continue;
		}

		const span = lines.reduce(
			(max, other) =>
				Math.max(
					max,
					sharedSpan({ current: line.box, other: other.box, axis, limit }),
				),
			0,
		);

		if (span <= 0) {
			continue;
		}

		matches.push(node);

		if (span > best.span) {
			best.span = span;
			best.index = matches.length - 1;
		}
	}

	return { path: matches, index: best.index };
}

function members(host: HTMLElement, node: HTMLElement) {
	const axis = mode(host);

	if (!axis || !node.parentElement) {
		return [node];
	}

	return (
		groups(node.parentElement, axis).find((line) => line.items.includes(node))
			?.items ?? [node]
	);
}

export const tracks = {
	mode,
	candidates,
	members,
	groups,
	groupCells,
	measure,
};
