import type { Layout } from "../../canvas";
import type { Measurement } from "../../selection/target";
import type { Tracks } from "../collect";
import { flowMembers } from "../members";
import { plan } from "../plan";
import { region } from "../region";
import { resize } from "./resize";
import { trackDivider } from "./track";

interface ResizeOptions {
	measurement: Measurement;
	tracks?: Tracks;
	items: HTMLElement[];
	layout: Layout;
	edge: string;
}

export function divider({
	measurement,
	tracks,
	items,
	layout,
	edge,
}: ResizeOptions) {
	const [item] = items;

	if (tracks) {
		const adjust = trackDivider({ measurement, items, tracks, layout, edge });

		if (adjust) {
			return (delta: { dx: number; dy: number }) => {
				const change = adjust(delta);

				return change && (plan(change.ctx, change.tile) ?? { result: layout });
			};
		}
	}

	const ctx = flowMembers(layout).includes(item)
		? region(layout, { items: [item], measurement })
		: undefined;

	if (!ctx) {
		return;
	}

	return (delta: { dx: number; dy: number }) => {
		const tile = resize(ctx.tree.tile, {
			index: ctx.nodes.indexOf(item),
			area: ctx.tree.box,
			edge,
			delta,
		});

		return tile === ctx.tree.tile
			? undefined
			: (plan({ ...ctx, items }, tile) ?? { result: layout });
	};
}
