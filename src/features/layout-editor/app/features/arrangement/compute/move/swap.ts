import type { Tile } from "../../../geometry/flow/arrange";

export function swap(
	tile: Tile,
	{ source, target }: { source: number; target: number },
): Tile {
	if (typeof tile === "number") {
		if (tile === source) {
			return target;
		}

		return tile === target ? source : tile;
	}

	const first = tile.parts.find((part) => part.tile === source);
	const second = tile.parts.find((part) => part.tile === target);
	const parts = tile.parts.map((part) => {
		if (first && second) {
			if (part === first) {
				return second;
			}

			return part === second ? first : part;
		}

		return {
			...part,
			tile: swap(part.tile, { source, target }),
		};
	});

	return { ...tile, parts };
}
