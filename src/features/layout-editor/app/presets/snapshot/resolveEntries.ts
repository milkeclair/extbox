import { resolve } from "@web/identification/resolve";
import type { Preset } from "./capture";

function resolveEntry({ selector, patch }: Preset["entries"][number]) {
	const hasSize = patch.width !== undefined || patch.height !== undefined;
	const isResize =
		hasSize &&
		Object.keys(patch).every((key) =>
			["width", "height", "x", "y"].includes(key),
		);

	return resolve(selector, isResize);
}

export function resolveEntries(entries: Preset["entries"]) {
	const targets = entries.map(resolveEntry);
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
	return targets.map((target, index) =>
		target && duplicates.has(target)
			? resolve(entries[index].selector)
			: target,
	);
}
