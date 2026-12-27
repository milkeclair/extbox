import type { Tile } from "../../layout/flow/arrange";
import { remap } from "../../layout/flow/remap";
import { validateGrid } from "../../layout/grid/validate";
import type { Collection, Patch } from "../../layout/render/canvas";
import type { Preset } from "./capture";
import type { ActivePreset } from "./compose";
import { linked } from "./linked";
import { overlay } from "./overlay";
import { resolveEntries } from "./resolveEntries";

export function restorePreset(
	preset: Pick<Preset, "entries"> & Partial<Pick<ActivePreset, "sources">>,
) {
	if (!preset.sources) {
		return restoreSingle(preset);
	}

	// 異なるセレクターが同じ要素を指す場合も要素単位で合成する。
	const layout = preset.sources.reduce<ReadonlyMap<HTMLElement, Patch>>(
		(base, source) => overlay(base, restoreSingle(source) ?? new Map()),
		new Map(),
	);

	return layout.size || !preset.entries.length ? layout : undefined;
}

function restoreSingle(preset: Pick<Preset, "entries">) {
	const layout = new Map<HTMLElement, Patch>();

	if (!Array.isArray(preset.entries)) {
		throw Error("保存した配置が空です");
	}

	const targets = resolveTargets(preset.entries);
	const kept = targets.flatMap((target, index) => (target ? [index] : []));

	for (const [index, target] of targets.entries()) {
		if (!target) {
			continue;
		}

		const { selector, patch } = preset.entries[index];

		if (layout.has(target)) {
			throw Error("配置対象が重複しています");
		}

		const {
			x,
			y,
			width,
			height,
			free,
			widths: rules,
			grid,
			...options
		} = patch;

		if (!validBox(patch)) {
			throw Error("保存した寸法が不正です");
		}

		if (patch.flow !== undefined) {
			options.flow = remap(patch.flow, kept);
		}

		const collection = restoreCollection({ widths: rules, grid }, selector);
		const box = [x, y, width, height, free].some((value) => value !== undefined)
			? { x, y, width, height, free }
			: undefined;
		layout.set(target, { ...options, collection, box });
	}

	// 最後のレイヤーを削除した空の配置と、まだ対象が現れていない配置を区別する。
	return layout.size || !preset.entries.length ? layout : undefined;
}

function resolveTargets(entries: Preset["entries"]) {
	const indices = new Set<number>();
	const patches = entries.map(({ patch: { flow, group } }) => ({
		flow,
		group,
	}));

	for (const { patch } of entries) {
		if (patch.grid !== undefined) {
			validateGrid(patch.grid);
		}

		if (patch.flow !== undefined) {
			validate(patch.flow, { indices, length: entries.length });
		}
	}

	return linked(patches, resolveEntries(entries));
}

function restoreCollection(
	{ widths: rules, grid }: Collection,
	selector: string,
) {
	const widths = restoreWidths(rules, selector);

	if (widths || grid) {
		return { ...(widths && { widths }), ...(grid && { grid }) };
	}
}

function restoreWidths(widths: Collection["widths"], selector: string) {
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
