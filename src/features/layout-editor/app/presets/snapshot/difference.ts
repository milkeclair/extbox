import type { Box } from "@web/geometry/snapshot";
import { reindex } from "../../layout/flow/reindex";
import { remap } from "../../layout/flow/remap";
import { flowMembers } from "../../layout/regions/members";
import type { Layout, Patch } from "../../layout/render/canvas";

function changedBox(box: Patch["box"], base: Patch["box"]) {
	const result: Partial<Box> & { free?: boolean } = {};

	for (const key of ["x", "y", "width", "height"] as const) {
		if (box?.[key] !== undefined && box[key] !== base?.[key]) {
			result[key] = box[key];
		}
	}

	if (box?.free !== undefined && box.free !== base?.free) {
		result.free = box.free;
	}

	return Object.keys(result).length ? result : undefined;
}

type Properties = Omit<Patch, "flow" | "group">;

function changes(patch: Properties, base: Properties) {
	const result: Properties = {};
	const box = changedBox(patch.box, base.box);

	if (
		patch.collection?.grid &&
		JSON.stringify(patch.collection?.grid) !==
			JSON.stringify(base.collection?.grid)
	) {
		result.collection = { grid: patch.collection.grid };
	}

	if (box) {
		result.box = box;
	}

	for (const key of ["hidden", "locked", "scroll"] as const) {
		if (patch[key] !== undefined && patch[key] !== base[key]) {
			result[key] = patch[key];
		}
	}

	const rules = patch.collection?.widths?.filter(
		(rule) =>
			!base.collection?.widths?.some(
				(other) =>
					other.selector === rule.selector && other.width === rule.width,
			),
	);

	if (rules?.length) {
		result.collection = { ...result.collection, widths: rules };
	}

	return result;
}

export function difference<T>(current: Layout<T>, base: Layout<T>): Layout<T> {
	if (!base.size) {
		return current;
	}

	const nodes = [...base.keys()];
	const order = [...current.keys()].map((node) => nodes.indexOf(node));
	const result = new Map<T, Patch>();

	for (const [node, patch] of current) {
		const prior = base.get(node) ?? {};
		const delta: Patch = changes(patch, prior);

		if (patch.group && patch.group !== prior.group) {
			delta.group = patch.group;
		}

		if (patch.flow !== undefined) {
			const inherited =
				prior.flow === undefined ? undefined : remap(prior.flow, order);

			if (JSON.stringify(patch.flow) !== JSON.stringify(inherited)) {
				delta.flow = patch.flow;
			}
		}

		result.set(node, delta);
	}

	return compact(current, result);
}

function compact<T>(current: Layout<T>, result: Map<T, Patch>) {
	const members = new Set(flowMembers(result));

	for (const [node, patch] of result) {
		if (!members.has(node) && !Object.keys(patch).length) {
			result.delete(node);
		}
	}

	return reindex(current, result);
}
