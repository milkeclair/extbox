import type { Patch } from "../layout/canvas";
import { place } from "../layout/place";
import type { Properties } from "./properties";

interface GapOptions {
	properties: Properties;
	current: Patch;
	box: DOMRect;
}

export function fillGap({
	properties: { ui, items, layout, commit },
	current,
	box,
}: GapOptions) {
	const { button, panel } = ui;

	if (
		items.length === 2 &&
		(current.x || current.y) &&
		!current.fixed &&
		!current.collapse
	) {
		button({
			label: "元の空白を埋める",
			action: () => {
				const second = items[1];
				const from = second.getBoundingClientRect();
				const target = {
					x: box.x - (current.x ?? 0),
					y: box.y - (current.y ?? 0),
					width: box.width,
					height: box.height,
				};
				commit(
					new Map(layout).set(
						second,
						place({ layout, node: second, from, to: target }),
					),
				);
			},
			parent: panel,
		}).title = "最初に選んだブロックの元の位置に、次のブロックを配置";
	}
}
