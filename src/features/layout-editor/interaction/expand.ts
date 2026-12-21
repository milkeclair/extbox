import type { Tile } from "../layout/flow/arrange";
import type { Branch } from "../layout/flow/compose";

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
