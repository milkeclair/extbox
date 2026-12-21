import type { Tile } from "./arrange";
import type { Branch } from "./compose";

export function expand(tile: Tile, lines: Branch[]): Tile {
	if (typeof tile === "number") {
		return lines[tile].tile;
	}

	return {
		...tile,
		parts: tile.parts.map((part) => ({
			...part,
			tile: expand(part.tile, lines),
		})),
	};
}
