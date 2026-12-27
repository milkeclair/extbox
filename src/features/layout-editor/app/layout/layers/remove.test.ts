import { expect, test } from "bun:test";
import type { Layout } from "../render/canvas";
import { listLayers } from "./list";
import { removeLayer } from "./remove";

test("類似要素の幅を一つだけ外し、同じ一覧の変更を保持する", () => {
	const first = { selector: "article", width: 450 };
	const second = { selector: "figure", width: 320 };
	const layout: Layout<string> = new Map([
		["feed", { locked: true, collection: { widths: [first, second] } }],
	]);
	const layers = listLayers(layout);
	expect(layers.map((layer) => layer.kind)).toEqual([
		"locked",
		"widths",
		"widths",
	]);
	const result = removeLayer(layout, layers[1]);
	expect(result.get("feed")).toEqual({
		locked: true,
		collection: { widths: [second] },
	});
	expect(layout.get("feed")?.collection?.widths).toHaveLength(2);
});

test("グループ解除後も分割を保ち、配置を外しても非表示設定を残す", () => {
	const layout: Layout<string> = new Map([
		["first", { group: "pair" }],
		[
			"left",
			{
				group: "pair",
				flow: {
					axis: "width",
					gap: 0,
					parts: [
						{ tile: 2, weight: 1 },
						{ tile: 1, weight: 1 },
					],
				},
			},
		],
		["right", { hidden: true }],
	]);
	const result = removeLayer(layout, {
		kind: "group",
		nodes: ["first", "left"],
	});
	const [flow] = listLayers(result);
	expect(flow).toEqual({ kind: "flow", nodes: ["right", "left"] });
	const remaining = removeLayer(result, flow);
	expect([...remaining]).toEqual([["right", { hidden: true }]]);
});
