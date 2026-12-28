import { isRecord } from "@extension/backup/record";
import { validate } from "../app/layout/flow/validate";
import { validateGrid } from "../app/layout/grid/validate";
import type { Preset } from "../app/presets/snapshot/capture";

function text(value: unknown) {
	return typeof value === "string" && value.length > 0;
}

function strings(value: unknown) {
	return Array.isArray(value) && value.every(text);
}

function shape(value: unknown) {
	return (
		value === undefined ||
		(isRecord(value) &&
			text(value.root) &&
			strings(value.path) &&
			(value.children === undefined || strings(value.children)))
	);
}

function address(value: unknown) {
	return isRecord(value) && text(value.selector) && shape(value.shape);
}

function width(value: unknown) {
	return (
		isRecord(value) &&
		text(value.selector) &&
		typeof value.width === "number" &&
		Number.isFinite(value.width) &&
		value.width > 0 &&
		value.excluded === undefined &&
		shape(value.structure)
	);
}

function dimension(key: string, value: unknown) {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return false;
	}

	return key === "x" || key === "y" || value > 0;
}

function flag(key: string, value: unknown) {
	return (
		["free", "hidden", "scroll", "locked"].includes(key) &&
		typeof value === "boolean"
	);
}

function checkWidths(value: unknown) {
	if (!Array.isArray(value) || !value.every(width)) {
		throw Error("幅の設定が不正です");
	}
}

function checkPatch(
	patch: Record<string, unknown>,
	limits: { indices: Set<number>; length: number },
) {
	for (const [key, value] of Object.entries(patch)) {
		switch (key) {
			case "grid":
				validateGrid(value);
				break;
			case "flow":
				validate(value, limits);
				break;
			case "widths":
				checkWidths(value);
				break;
			case "x":
			case "y":
			case "width":
			case "height":
				if (!dimension(key, value)) {
					throw Error("配置の寸法が不正です");
				}
				break;
			case "group":
				if (!text(value)) {
					throw Error("グループが不正です");
				}
				break;
			default:
				if (!flag(key, value)) {
					throw Error("配置の設定が不正です");
				}
		}
	}
}

export function checkPreset(value: unknown): asserts value is Preset {
	if (
		!isRecord(value) ||
		!text(value.name) ||
		typeof value.pattern !== "string" ||
		!value.pattern.startsWith("/") ||
		!Array.isArray(value.entries) ||
		(value.id !== undefined && !text(value.id)) ||
		value.sources !== undefined
	) {
		throw Error("プリセットが不正です");
	}

	const limits = { indices: new Set<number>(), length: value.entries.length };

	for (const entry of value.entries) {
		if (!isRecord(entry) || !address(entry) || !isRecord(entry.patch)) {
			throw Error("配置対象が不正です");
		}

		const alternatives = entry.alternatives;

		if (
			alternatives !== undefined &&
			(!Array.isArray(alternatives) || !alternatives.every(address))
		) {
			throw Error("配置対象の候補が不正です");
		}

		checkPatch(entry.patch, limits);
	}
}
