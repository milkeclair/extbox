import { boxBounds } from "../../geometry/bounds";
import { tileLeaves } from "../../geometry/flow/arrange";
import { rectangles } from "../../geometry/flow/rectangles";
import type { Box } from "../../geometry/snapshot";
import type { Layout } from "../canvas";

export function positions(layout: Layout) {
	const nodes = [...layout.keys()];
	const targets = new Map<HTMLElement, Box>();

	for (const { flow } of layout.values()) {
		if (flow === undefined) {
			continue;
		}

		const members = tileLeaves(flow).map((index) => nodes[index]);

		if (members.some((node) => !node?.isConnected)) {
			continue;
		}

		const area = boxBounds(members.map((node) => node.getBoundingClientRect()));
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
