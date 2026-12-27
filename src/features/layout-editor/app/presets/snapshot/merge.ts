import { remap } from "../../layout/flow/remap";
import type { Preset } from "./capture";
import { linked } from "./linked";
import { resolveEntries } from "./resolveEntries";

type Entries = Preset["entries"];

export function mergeEntries(previous: Entries, current: Entries) {
	const patches = previous.map(({ patch: { flow, group } }) => ({
		flow,
		group,
	}));
	const targets = linked(patches, resolveEntries(previous));
	const updated = new Set(current.map((entry) => entry.selector));

	// このページで復元できなかった分割も、編集済みの対象と重なれば一式を置き換える。
	const retained = linked(
		patches,
		previous.map(({ selector }, index) =>
			targets[index] || updated.has(selector) ? undefined : index,
		),
	);
	const indices = retained.filter((index) => index !== undefined);

	// 新しい配置を先頭に置き、引き継いだ分割の参照番号だけを付け替える。
	const order = [...current.map(() => -1), ...indices];
	const resolved = resolveEntries(current);
	const result = current.map((entry, index) => {
		const target = resolved[index];
		const prior = target && previous[targets.indexOf(target)];

		if (!prior?.alternatives) {
			return entry;
		}

		const alternatives = [prior, ...prior.alternatives]
			.filter(
				(item) =>
					item.selector !== entry.selector ||
					JSON.stringify(item.shape) !== JSON.stringify(entry.shape),
			)
			.map(({ selector, shape }) => ({ selector, shape }));

		return { ...entry, alternatives };
	});

	for (const index of indices) {
		const entry = previous[index];
		const { patch } = entry;
		const flow = patch.flow;

		result.push(
			flow === undefined
				? previous[index]
				: { ...entry, patch: { ...patch, flow: remap(flow, order) } },
		);
	}

	return result;
}
