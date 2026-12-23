import type { Tile } from "./arrange";

export function remap(tile: Tile, indices: number[]): Tile {
	if (typeof tile === "number") {
		return indices.indexOf(tile);
	}

	return {
		...tile,
		parts: tile.parts.map((part) => ({
			...part,
			tile: remap(part.tile, indices),
		})),
	};
}
