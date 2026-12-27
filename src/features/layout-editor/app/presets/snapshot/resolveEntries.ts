import { match } from "@web/structure/match";
import type { Preset } from "./capture";

function resolveEntry(
	entry: Preset["entries"][number],
	{ canInfer = true } = {},
) {
	const { patch } = entry;
	const hasSize = patch.width !== undefined || patch.height !== undefined;
	const isResize =
		hasSize &&
		Object.keys(patch).every((key) =>
			["width", "height", "x", "y"].includes(key),
		);

	const matches = new Set(
		[entry, ...(entry.alternatives ?? [])]
			.map((item) => match(item, canInfer && isResize))
			.filter((node) => node !== undefined),
	);

	return matches.size === 1 ? matches.values().next().value : undefined;
}

export function resolveEntries(entries: Preset["entries"]) {
	const targets = entries.map((entry) => resolveEntry(entry));
	const seen = new Set<HTMLElement>();
	const duplicates = new Set<HTMLElement>();

	for (const target of targets) {
		if (!target) {
			continue;
		}

		if (seen.has(target)) {
			duplicates.add(target);
		}

		seen.add(target);
	}

	// 同じ枠に複数の設定が集まった場合は、子要素まで一致した設定だけを使う。
	const resolved = targets.map((target, index) =>
		target && duplicates.has(target)
			? resolveEntry(entries[index], { canInfer: false })
			: target,
	);

	return resolved.map((node) =>
		node &&
		duplicates.has(node) &&
		resolved.indexOf(node) !== resolved.lastIndexOf(node)
			? undefined
			: node,
	);
}
