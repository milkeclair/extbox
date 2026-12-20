import type { Box } from "../geometry";

export type Axis = "width" | "height";
export type Tile = number | Strip;
export interface Strip {
	axis: Axis;
	gap: number;
	parts: { tile: Tile; weight: number }[];
}

function leaves(tile: Tile): number[] {
	return typeof tile === "number"
		? [tile]
		: tile.parts.flatMap((part) => leaves(part.tile));
}

function divide(strip: Strip, box: Box) {
	const { axis, parts, gap } = strip;
	const start = axis === "width" ? "x" : "y";
	const available = box[axis] - gap * (parts.length - 1);
	const sum = parts.reduce((total, part) => total + part.weight, 0);
	const cursor = { offset: box[start] };

	return parts.map(({ tile, weight }) => {
		const length = (available * weight) / sum;
		const area = { ...box, [start]: cursor.offset, [axis]: length };
		cursor.offset += length + gap;

		return { tile, area };
	});
}

function rectangles(tile: Tile, box: Box): [number, Box][] {
	if (typeof tile === "number") {
		return [[tile, box]];
	}

	return divide(tile, box).flatMap(({ tile: child, area }) =>
		rectangles(child, area),
	);
}

const minimum = 32;

export const arrange = { minimum, leaves, divide, rectangles };
