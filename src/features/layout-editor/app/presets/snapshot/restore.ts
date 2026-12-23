import { resolve } from "@web/identification/resolve";
import type { Tile } from "../../layout/flow/arrange";
import type { Patch } from "../../layout/render/canvas";
import type { Preset } from "./capture";

export function restorePreset(preset: Pick<Preset, "entries">) {
	const layout = new Map<HTMLElement, Patch>();

	if (!Array.isArray(preset.entries) || !preset.entries.length) {
		throw Error("保存した配置が空です");
	}

	const indices = new Set<number>();

	for (const { selector, patch } of preset.entries) {
		const target = resolve(selector);

		if (!target) {
			return;
		}

		if (layout.has(target)) {
			throw Error("配置対象が重複しています");
		}

		const { x, y, width, height, free, ...options } = patch;

		if (!validBox(patch)) {
			throw Error("保存した寸法が不正です");
		}

		if (patch.flow !== undefined) {
			validate(patch.flow, { indices, length: preset.entries.length });
		}

		const widths = restoreWidths(options.widths, selector);
		const box = [x, y, width, height, free].some((value) => value !== undefined)
			? { x, y, width, height, free }
			: undefined;
		layout.set(target, { ...options, widths, box });
	}

	return layout;
}

function restoreWidths(widths: Patch["widths"], selector: string) {
	if (
		widths &&
		(!Array.isArray(widths) ||
			widths.some(
				(rule) =>
					typeof rule.selector !== "string" ||
					!rule.selector ||
					!Number.isFinite(rule.width) ||
					rule.width <= 0 ||
					rule.excluded !== undefined,
			))
	) {
		throw Error("類似要素の設定が不正です");
	}

	return widths?.map((rule) => ({
		selector: rule.selector,
		width: rule.width,
		scope: { selector, page: location.href },
	}));
}

function validBox(
	box: Pick<Preset["entries"][number]["patch"], "x" | "y" | "width" | "height">,
) {
	const { x, y, width, height } = box;

	return (
		[x, y, width, height].every(
			(value) => value === undefined || Number.isFinite(value),
		) &&
		(width === undefined || width > 0) &&
		(height === undefined || height > 0)
	);
}

function validate(
	tile: Tile,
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
		!["width", "height"].includes(tile.axis) ||
		!Number.isFinite(tile.gap) ||
		tile.gap < 0 ||
		!Array.isArray(tile.parts) ||
		tile.parts.length < 2
	) {
		throw Error("配置の分割方法が不正です");
	}

	for (const part of tile.parts) {
		if (!Number.isFinite(part.weight) || part.weight <= 0) {
			throw Error("配置の比率が不正です");
		}

		validate(part.tile, limits);
	}
}
