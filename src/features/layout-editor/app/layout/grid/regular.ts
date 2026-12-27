import { place } from "./place";
import type { GridRule } from "./rule";
import type { SetStyle } from "./styles";

export interface Cell {
	node: HTMLElement;
	set: SetStyle;
	full: boolean;
}

function prepare(
	{ set, full }: Cell,
	{ isHorizontal }: { isHorizontal: boolean },
) {
	set("order", "0");
	set("min-width", "0");
	set("max-width", isHorizontal && !full ? "min(85%, 360px)" : "100%");
	set("box-sizing", "border-box");
	set("width", isHorizontal && !full ? "max-content" : "100%");
	set("align-self", "start");
	set("justify-self", "start");
	set("margin-inline-end", "0px");
	set("margin-block-end", "0px");
}

function arrange(
	cells: Cell[],
	{ rule, line }: { rule: GridRule; line: number },
) {
	const isHorizontal = rule.direction === "horizontal";
	const axis = isHorizontal ? "width" : "height";
	const sizes = cells.map(({ node }) => ({
		size: node.getBoundingClientRect()[axis],
	}));
	const positions = place(sizes, rule);

	for (const [index, { set }] of cells.entries()) {
		const { track, offset } = positions[index];
		const slot = String(track + 1);
		set("grid-row", isHorizontal ? slot : String(line));
		set("grid-column", isHorizontal ? String(line) : slot);
		set("margin-inline-start", isHorizontal ? `${offset}px` : "0px");
		set("margin-block-start", isHorizontal ? "0px" : `${offset}px`);
	}
}

function prepareRoot(set: SetStyle, rule: GridRule) {
	const isHorizontal = rule.direction === "horizontal";
	const tracks = `repeat(${rule.count},minmax(0,1fr))`;
	set("display", "grid");
	set("grid-template-areas", "none");
	set("grid-template-columns", isHorizontal ? "100%" : tracks);
	set(
		"grid-template-rows",
		isHorizontal ? `repeat(${rule.count},auto)` : "none",
	);
	set("grid-auto-rows", "auto");
	set("grid-auto-columns", "100%");
	set("row-gap", `${rule.gap}px`);
	set("column-gap", `${rule.gap}px`);
	set("align-content", "start");
	set("grid-auto-flow", "row");

	if (isHorizontal) {
		set("overflow-x", "auto");
	}

	return isHorizontal;
}

function aligned(cell: Cell) {
	prepare(cell, { isHorizontal: false });
	cell.set("grid-row", "auto");
	cell.set("grid-column", cell.full ? "1 / -1" : "auto");
	cell.set("margin-inline-start", "0px");
	cell.set("margin-block-start", "0px");
}

export function regular(
	cells: Cell[],
	{ set, rule }: { set: SetStyle; rule: GridRule },
) {
	const isHorizontal = prepareRoot(set, rule);

	if (!isHorizontal && rule.mode === "grid") {
		cells.forEach(aligned);

		return;
	}

	const batch: Cell[] = [];
	const cursor = { line: 1 };

	for (const cell of cells) {
		prepare(cell, { isHorizontal });

		if (!cell.full) {
			batch.push(cell);
			continue;
		}

		// 見出しや追加読み込みの境界をまたいで項目を詰めない。
		if (batch.length) {
			arrange(batch.splice(0), { rule, line: cursor.line++ });
		}

		const line = String(cursor.line++);
		cell.set("grid-column", isHorizontal ? line : "1 / -1");
		cell.set("grid-row", isHorizontal ? "1 / -1" : line);
	}

	arrange(batch, { rule, line: cursor.line });
}
