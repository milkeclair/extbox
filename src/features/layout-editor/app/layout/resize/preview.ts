import { boxBounds } from "@web/geometry/bounds";
import { resizeBox } from "@web/geometry/resize";
import { scale } from "@web/geometry/scale";
import type { Box } from "@web/geometry/snapshot";
import type { Tracks } from "../regions/collect";
import type { Layout } from "../render/canvas";
import type { Measurement } from "../selection/target";
import { divider } from "./divider";
import { neighbor } from "./neighbor";
import { place } from "./place";

interface Changes {
	initial: Layout;
	measurement: Pick<Measurement, "box">;
}

function prepare({ initial, measurement }: Changes) {
	return function apply(targets: Map<HTMLElement, Box>) {
		const layout = new Map(initial);

		for (const [node, to] of targets) {
			const from = measurement.box(node);
			place({ layout, node, from, to });
		}

		return layout;
	};
}

interface ResizeOptions {
	measurement: Measurement;
	items: HTMLElement[];
	edge: string;
	initial: Layout;
	tracks?: Tracks;
}

export function resizeDrag(options: ResizeOptions) {
	const { items, measurement, edge, initial } = options;
	const boxes = new Map(items.map((item) => [item, measurement.box(item)]));
	const area = boxBounds([...boxes.values()]);
	const apply = prepare({ initial, measurement });
	const { boundary, resizeNeighbor } = resizeLimits(options, area);

	function move(delta: { dx: number; dy: number; keepRatio: boolean }) {
		const target = resizeBox({
			box: area,
			edge,
			delta,
			keepRatio: delta.keepRatio,
		});

		if (boundary) {
			const preview = boundary(delta);

			if (preview) {
				return { ...preview, label: "サイズ変更" };
			}

			const result = apply(scale({ boxes, area, target }));

			return { result, target, label: "サイズ変更" };
		}

		const pair = resizeNeighbor?.(target);
		const current = pair?.current ?? target;

		if (delta.keepRatio && current.width !== target.width) {
			return {
				result: initial,
				target: area,
				label: "隣の領域との比率を維持できません",
			};
		}

		const targets = scale({ boxes, area, target: current });

		if (pair && current.width !== area.width) {
			targets.set(pair.node, pair.adjacent);
		}

		return {
			result: apply(targets),
			target: current,
			targets,
			label: "サイズ変更",
		};
	}

	return { move };
}

function resizeLimits(
	{ measurement, tracks, items, initial, edge }: ResizeOptions,
	area: Box,
) {
	const boundary = divider({
		measurement,
		tracks,
		items,
		layout: initial,
		edge,
	});
	const resizeNeighbor =
		!boundary && items.length === 1
			? neighbor({ edge, measurement, layout: initial, box: area })
			: undefined;

	return { boundary, resizeNeighbor };
}
