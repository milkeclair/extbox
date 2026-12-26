import { resolve } from "@web/identification/resolve";
import { remap } from "../../layout/flow/remap";
import type { Preset } from "./capture";
import { linked } from "./linked";

type Entries = Preset["entries"];

export function mergeEntries(previous: Entries, current: Entries) {
	const patches = previous.map(({ patch: { flow, group } }) => ({
		flow,
		group,
	}));
	const targets = linked(
		patches,
		previous.map(({ selector }) => resolve(selector)),
	);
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
	const result = [...current];

	for (const index of indices) {
		const { selector, patch } = previous[index];
		const flow = patch.flow;

		result.push(
			flow === undefined
				? previous[index]
				: { selector, patch: { ...patch, flow: remap(flow, order) } },
		);
	}

	return result;
}
