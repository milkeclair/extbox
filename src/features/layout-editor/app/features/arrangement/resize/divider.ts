import type { Layout } from "../canvas";
import type { Tracks } from "../flow/collect";
import { region } from "../flow/region";
import { flowMembers } from "../members";
import { plan } from "../plan";
import { resize } from "./resize";
import { trackDivider } from "./track";

interface ResizeOptions {
	tracks?: Tracks;
	items: HTMLElement[];
	layout: Layout;
	edge: string;
}

export function divider({ tracks, items, layout, edge }: ResizeOptions) {
	const [item] = items;

	if (tracks) {
		const adjust = trackDivider({ items, tracks, layout, edge });

		if (adjust) {
			return (delta: { dx: number; dy: number }) => {
				const change = adjust(delta);

				return change && (plan(change.ctx, change.tile) ?? { result: layout });
			};
		}
	}

	const ctx = flowMembers(layout).includes(item)
		? region(layout, [item])
		: undefined;

	if (!ctx) {
		return;
	}

	return (delta: { dx: number; dy: number }) => {
		const tile = resize(ctx.tile, {
			index: ctx.nodes.indexOf(item),
			area: ctx.box,
			edge,
			delta,
		});

		return tile === ctx.tile
			? undefined
			: (plan({ ...ctx, items }, tile) ?? { result: layout });
	};
}
