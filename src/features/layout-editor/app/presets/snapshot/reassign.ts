import { locator } from "@web/identification/locator";
import { address } from "@web/structure/address";
import { reindex } from "../../layout/flow/reindex";
import type { Layout } from "../../layout/render/canvas";
import type { Preset } from "./capture";
import { overlay } from "./overlay";
import { resolveEntries } from "./resolveEntries";
import { restorePreset } from "./restore";

export function reassign({
	current,
	entries,
	index,
	node,
}: {
	current: Layout;
	entries: Preset["entries"];
	index: number;
	node: HTMLElement;
}) {
	const selector = locator(node);
	const prior = entries[index];

	if (!selector || !prior) {
		throw Error("別の範囲を選択してください");
	}

	const alternative = address(node, selector);
	const alternatives = [...(prior.alternatives ?? []), alternative];
	const next = entries.with(index, { ...prior, alternatives });
	const matches = resolveEntries(next);

	if (
		matches[index] !== node ||
		matches.indexOf(node) !== matches.lastIndexOf(node)
	) {
		throw Error("ほかの変更と重なるため再指定できません");
	}

	// 分割・グループは全員がそろった時点で追加し、編集途中の別の変更は保つ。
	const previous = restorePreset({ entries });
	const restored = restorePreset({ entries: next }) ?? new Map();
	const added = new Map([...restored].filter(([item]) => !previous?.has(item)));
	const layout = overlay(current, reindex(restored, added));

	return { entries: next, layout };
}
