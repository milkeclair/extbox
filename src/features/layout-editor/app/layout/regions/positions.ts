import { boxBounds } from "@web/geometry/bounds";
import type { Box } from "@web/geometry/snapshot";
import { tileLeaves } from "../flow/arrange";
import { rectangles } from "../flow/rectangles";
import type { Layout } from "../render/canvas";

export function positions(layout: Layout, boxes: Map<HTMLElement, Box>) {
	const nodes = [...layout.keys()];
	const targets = new Map<HTMLElement, Box>();

	for (const { flow } of layout.values()) {
		if (flow === undefined) {
			continue;
		}

		const members = tileLeaves(flow).map((index) => nodes[index]);

		if (members.some((node) => !boxes.has(node))) {
			continue;
		}

		const area = boxBounds(members.flatMap((node) => boxes.get(node) ?? []));
		const placements = rectangles(flow, area);

		if (placements.some(([, box]) => box.width < 1 || box.height < 1)) {
			continue;
		}

		for (const [index, box] of placements) {
			const node = nodes[index];
			const patch = layout.get(node)?.box;

			// 隣との分割線がない外辺では、配置枠内の個別のサイズ変更を反映する。
			targets.set(node, {
				x: box.x + (patch?.x ?? 0),
				y: box.y + (patch?.y ?? 0),
				width: patch?.width ?? box.width,
				height: patch?.height ?? box.height,
			});
		}
	}

	return targets;
}
