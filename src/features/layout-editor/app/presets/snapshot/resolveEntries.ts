import { match } from "@web/structure/match";
import { tileLeaves } from "../../layout/flow/arrange";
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

// 同じ種類の領域が後から増えたときだけ、分割相手の直下の兄弟に絞り込む。
function sibling(entry: Preset["entries"][number], parent: HTMLElement) {
	if (
		entry.shape ||
		entry.alternatives?.length ||
		!/^[a-z][a-z0-9-]*$/.test(entry.selector)
	) {
		return;
	}

	const matches = [...document.querySelectorAll(entry.selector)];
	const peers = matches.filter((node) => node.parentElement === parent);

	if (
		matches.length > 1 &&
		peers.length === 1 &&
		peers[0] instanceof HTMLElement
	) {
		return peers[0];
	}
}

function resolveSplit(
	entries: Preset["entries"],
	targets: (HTMLElement | undefined)[],
) {
	for (const { patch } of entries) {
		if (patch.flow === undefined) {
			continue;
		}

		const members = tileLeaves(patch.flow);
		const missing = members.filter((index) => !targets[index]);
		const parents = new Set(
			members.flatMap((index) => targets[index]?.parentElement ?? []),
		);
		const [parent] = parents;
		const entry = entries[missing[0]];

		if (missing.length === 1 && parents.size === 1 && entry) {
			targets[missing[0]] = sibling(entry, parent);
		}
	}
}

export function resolveEntries(entries: Preset["entries"]) {
	const targets = entries.map((entry) => resolveEntry(entry));
	resolveSplit(entries, targets);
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
