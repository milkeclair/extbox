import { isRecord } from "@extension/backup/record";

export function validate(
	tile: unknown,
	limits: { indices: Set<number>; length: number },
) {
	if (typeof tile === "number") {
		if (
			!Number.isInteger(tile) ||
			tile < 0 ||
			tile >= limits.length ||
			limits.indices.has(tile)
		) {
			throw Error("配置する要素の番号が不正です");
		}

		limits.indices.add(tile);

		return;
	}

	if (
		!isRecord(tile) ||
		(tile.axis !== "width" && tile.axis !== "height") ||
		typeof tile.gap !== "number" ||
		!Number.isFinite(tile.gap) ||
		tile.gap < 0 ||
		!Array.isArray(tile.parts) ||
		tile.parts.length < 2
	) {
		throw Error("配置の分割方法が不正です");
	}

	for (const part of tile.parts) {
		if (
			!isRecord(part) ||
			typeof part.weight !== "number" ||
			!Number.isFinite(part.weight) ||
			part.weight <= 0 ||
			(part.heightRatio !== undefined && !Number.isFinite(part.heightRatio))
		) {
			throw Error("配置の比率が不正です");
		}

		validate(part.tile, limits);
	}
}
