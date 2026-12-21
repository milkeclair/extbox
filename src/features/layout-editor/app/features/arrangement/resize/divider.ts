import { trackMode } from "../../selection/track/mode";
import type { Layout } from "../canvas";
import { region } from "../flow/region";
import { flowMembers } from "../members";
import { plan } from "../plan";
import { resize } from "./resize";
import { trackDivider } from "./track";

interface ResizeOptions {
	host: HTMLElement;
	items: HTMLElement[];
	layout: Layout;
	edge: string;
}

export function divider({ host, items, layout, edge }: ResizeOptions) {
	const axis = trackMode(host);
	const [item] = items;

	if (axis) {
		const adjust = trackDivider({ items, axis, layout, edge });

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
