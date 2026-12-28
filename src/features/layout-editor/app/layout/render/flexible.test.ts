import { expect, test } from "bun:test";
import { rectangles } from "../flow/rectangles";
import type { Layout } from "./canvas";
import { flexible } from "./flexible";

const area = { x: 0, y: 0, width: 600, height: 400 };
const flow = {
	axis: "width" as const,
	gap: 0,
	parts: [
		{ tile: 0, weight: 1 },
		{ tile: 1, weight: 1 },
	],
};

test("狭い画面では保存幅の比率を使い、非表示と元の寸法を保持する", () => {
	const original: Layout<string> = new Map([
		["first", { box: { width: 750, x: -20 }, flow }],
		["second", { box: { width: 250 } }],
		["hidden", { hidden: true }],
	]);

	const adjusted = flexible(original);
	const split = adjusted.get("first")?.flow;

	if (split === undefined) {
		throw Error("分割がありません");
	}

	const narrowMain = 450;
	const narrowSide = 150;
	expect(rectangles(split, area).map(([, box]) => box.width)).toEqual([
		narrowMain,
		narrowSide,
	]);
	expect(adjusted.get("hidden")?.hidden).toBe(true);
	expect(adjusted.get("first")?.box).toBeUndefined();
	expect(original.get("first")).toEqual({ box: { width: 750, x: -20 }, flow });
	expect(flow.parts.map((part) => part.weight)).toEqual([1, 1]);
});

test("全員の幅がない場合は既存の分割比を使い、自由配置を維持する", () => {
	const floating = { free: true, width: 240, x: 40 };
	const layout: Layout<string> = new Map([
		["first", { box: { width: 750 }, flow }],
		["second", {}],
		["floating", { box: floating }],
	]);
	const adjusted = flexible(layout);

	expect(adjusted.get("first")?.flow).toEqual(flow);
	expect(adjusted.get("floating")?.box).toEqual(floating);
});
