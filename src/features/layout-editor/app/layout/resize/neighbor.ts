import type { Box } from "@web/geometry/snapshot";
import type { Layout } from "../render/canvas";
import type { Measurement } from "../selection/target";

const minimumWidth = 88;

interface Options {
	edge: string;
	measurement: Pick<Measurement, "box" | "adjacent">;
	layout: Layout;
	box: Box;
}

export function neighbor({ edge, measurement, layout, box }: Options) {
	const { siblings } = measurement.adjacent;

	for (const node of siblings) {
		const other = measurement.box(node);
		const overlap =
			Math.min(box.y + box.height, other.y + other.height) -
			Math.max(box.y, other.y);
		const onLeft = other.x + other.width <= box.x + 1;
		const onRight = box.x + box.width <= other.x + 1;

		if (
			!other.width ||
			overlap <= 0 ||
			!((onLeft && edge.includes("w")) || (onRight && edge.includes("e")))
		) {
			continue;
		}

		return (target: Box) => {
			const patch = layout.get(node);

			if (patch?.locked) {
				return { node, current: box, adjacent: other };
			}

			const limit = Math.max(0, other.width - minimumWidth);
			const delta = Math.min(target.width - box.width, limit);
			const current = {
				...target,
				x: box.x - (onLeft ? delta : 0),
				width: box.width + delta,
			};
			const adjacent = {
				...other,
				x: other.x + (onLeft ? 0 : delta),
				width: other.width - delta,
			};

			return { node, current, adjacent };
		};
	}
}
