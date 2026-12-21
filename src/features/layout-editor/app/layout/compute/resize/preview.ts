import { boxBounds } from "../../bounds";
import type { Layout } from "../../canvas";
import type { Measurement } from "../../selection/target";

import type { Box } from "../../snapshot";
import type { Tracks } from "../collect";
import { divider } from "./divider";
import { resizeBox } from "./edge";
import { neighbor } from "./neighbor";
import { place } from "./place";

interface Placement {
	boxes: Map<HTMLElement, Box>;
	area: Box;
	target: Box;
}

// 複数選択はブロック間の比率を保ったまま配置先に収める。
function destinations({ boxes, area, target }: Placement) {
	const scaleX = target.width / area.width;
	const scaleY = target.height / area.height;
	const targets = new Map<HTMLElement, Box>();

	for (const [node, box] of boxes) {
		targets.set(node, {
			x: target.x + (box.x - area.x) * scaleX,
			y: target.y + (box.y - area.y) * scaleY,
			width: box.width * scaleX,
			height: box.height * scaleY,
		});
	}

	return targets;
}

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

export function resizeDrag({
	items,
	measurement,
	edge,
	initial,
	tracks,
}: ResizeOptions) {
	const boxes = new Map(items.map((item) => [item, measurement.box(item)]));
	const area = boxBounds([...boxes.values()]);
	const apply = prepare({ initial, measurement });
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

			const result = apply(destinations({ boxes, area, target }));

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

		const targets = destinations({ boxes, area, target: current });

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
