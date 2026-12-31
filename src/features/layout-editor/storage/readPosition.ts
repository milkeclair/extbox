import { isRecord } from "@extension/backup/record";

export function readPosition(value: unknown) {
	if (!isRecord(value)) {
		return;
	}

	const { x, y } = value;

	if (
		typeof x === "number" &&
		Number.isFinite(x) &&
		typeof y === "number" &&
		Number.isFinite(y)
	) {
		return { x, y };
	}
}
