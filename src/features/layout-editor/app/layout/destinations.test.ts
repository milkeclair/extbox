import { expect, test } from "bun:test";
import type { Box } from "@web/geometry/snapshot";
import { destinations } from "./destinations";

function candidate(box: Box) {
	const guide = {
		box,
		inset: { width: 10, height: 10 },
		available: ["center" as const],
		axis: undefined,
	};

	return {
		guide,
		node: { isConnected: true },
		resolve: () => ({
			preview: {
				result: new Map(),
				target: box,
				label: "入れ替え",
				guide: { ...guide, active: "center" as const },
			},
			contains: () => true,
		}),
	};
}

test("重なる親を外し、境界を共有する子の表示と判定を一致させる", () => {
	const zones = destinations();
	const parent = candidate({ x: 0, y: 0, width: 500, height: 300 });
	const left = candidate({ x: 0, y: 0, width: 200, height: 200 });
	const right = candidate({ x: 200, y: 0, width: 200, height: 200 });

	expect(zones.list([parent, left, right])).toEqual([left.guide, right.guide]);
	expect(zones.resolve({ x: 200, y: 20 })?.preview.target).toEqual(
		right.guide.box,
	);
	expect(zones.resolve({ x: 450, y: 20 })).toBeUndefined();
});
