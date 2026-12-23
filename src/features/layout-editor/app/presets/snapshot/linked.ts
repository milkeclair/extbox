import { tileLeaves } from "../../layout/flow/arrange";
import type { Patch } from "../../layout/render/canvas";

// グループと分割が重なる場合も、つながった要素を一緒に扱う。
export function linked<T>(
	patches: Pick<Patch, "flow" | "group">[],
	targets: (T | undefined)[],
) {
	const groups = new Map<string, number[]>();
	const sets: number[][] = [];

	for (const [index, { flow, group }] of patches.entries()) {
		if (flow !== undefined) {
			sets.push([index, ...tileLeaves(flow)]);
		}

		if (group) {
			const members = groups.get(group) ?? [];
			members.push(index);
			groups.set(group, members);
		}
	}

	const edges = new Map<number, number[]>();

	for (const [first, ...others] of [...sets, ...groups.values()]) {
		for (const other of others) {
			edges.set(first, [...(edges.get(first) ?? []), other]);
			edges.set(other, [...(edges.get(other) ?? []), first]);
		}
	}

	const missing = new Set(
		targets.flatMap((target, index) => (target === undefined ? [index] : [])),
	);

	for (const index of missing) {
		for (const member of edges.get(index) ?? []) {
			missing.add(member);
		}
	}

	return targets.map((target, index) =>
		missing.has(index) ? undefined : target,
	);
}
