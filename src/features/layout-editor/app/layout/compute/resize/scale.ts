import type { Box } from "../../snapshot";

interface Placement {
	boxes: Map<HTMLElement, Box>;
	area: Box;
	target: Box;
}

// 複数選択はブロック間の比率を保ったまま配置先に収める。
export function scale({ boxes, area, target }: Placement) {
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
