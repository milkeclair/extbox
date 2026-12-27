import { remap } from "../../layout/flow/remap";
import { flowMembers } from "../../layout/regions/members";
import type { Layout, Patch } from "../../layout/render/canvas";
import { linked } from "./linked";

type Properties = Omit<Patch, "flow" | "group">;

function combine(base: Properties, override: Properties) {
	const result = { ...base };

	for (const key of ["hidden", "locked", "scroll"] as const) {
		if (override[key] !== undefined) {
			result[key] = override[key];
		}
	}

	if (override.collection) {
		result.collection = { ...base.collection, ...override.collection };
	}

	if (override.box) {
		result.box = { ...base.box };

		for (const [key, value] of Object.entries(override.box)) {
			if (value !== undefined) {
				Object.assign(result.box, { [key]: value });
			}
		}
	}

	if (override.collection?.widths) {
		const rules = new Map(
			base.collection?.widths?.map((rule) => [rule.selector, rule]),
		);

		for (const rule of override.collection.widths) {
			rules.set(rule.selector, rule);
		}

		result.collection = { ...result.collection, widths: [...rules.values()] };
	}

	return result;
}

// 一部が競合した分割・グループは、下位側の全メンバーからまとめて外す。
function unblocked<T>(base: Layout<T>, overrides: Layout<T>) {
	const occupied = new Set(flowMembers(overrides));

	for (const [node, patch] of overrides) {
		if (patch.group || patch.flow !== undefined) {
			occupied.add(node);
		}
	}

	return linked(
		[...base.values()],
		[...base.keys()].map((node) => (occupied.has(node) ? undefined : node)),
	);
}

export function overlay<T>(base: Layout<T>, overrides: Layout<T>): Layout<T> {
	const available = unblocked(base, overrides);
	const merged = new Map<T, Patch>();

	for (const [index, [node, patch]] of [...base].entries()) {
		const value = { ...patch };

		if (available[index] === undefined) {
			delete value.flow;
			delete value.group;
		}

		merged.set(node, value);
	}

	const nodes = [...overrides.keys()];
	const order = [...new Set([...base.keys(), ...nodes])].map((node) =>
		nodes.indexOf(node),
	);

	for (const [node, patch] of overrides) {
		const value: Patch = combine(merged.get(node) ?? {}, patch);

		if (patch.flow !== undefined) {
			value.flow = remap(patch.flow, order);
		}

		if (patch.group) {
			value.group = patch.group;
		}

		merged.set(node, value);
	}

	return merged;
}
