export type Axis = "width" | "height";

export type Tile = number | Strip;

interface Part {
	tile: Tile;
	weight: number;
	heightRatio?: number;
}

export interface Strip {
	axis: Axis;
	gap: number;
	parts: Part[];
}

export function tileLeaves(tile: Tile): number[] {
	return typeof tile === "number"
		? [tile]
		: tile.parts.flatMap((part) => tileLeaves(part.tile));
}
