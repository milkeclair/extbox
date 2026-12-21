import type { Layout } from "../layout/canvas";
import { region } from "../layout/flow/region";
import { resize } from "../layout/flow/resize";
import { trackMode } from "../selection/mode";
import { flowMembers } from "./members";
import { plan } from "./plan";
import { trackDivider } from "./trackDivider";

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
