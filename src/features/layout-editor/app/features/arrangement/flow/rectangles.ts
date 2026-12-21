import type { Box } from "../../geometry/snapshot";
import type { Tile } from "./arrange";
import { divide } from "./divide";

export function rectangles(tile: Tile, box: Box): [number, Box][] {
	if (typeof tile === "number") {
		return [[tile, box]];
	}

	return divide(tile, box).flatMap(({ tile: child, area }) =>
		rectangles(child, area),
	);
}
