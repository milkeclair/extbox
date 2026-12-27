import { expect, test } from "bun:test";
import type { Layout } from "../../layout/render/canvas";
import { compose } from "./compose";
import { difference } from "./difference";
import { inheritLayer } from "./inherit";
import { overlay } from "./overlay";

test("幅だけ上書きして高さを継承し、表示指定は非表示に優先する", () => {
	const site = {
		name: "共通",
		pattern: "/*",
		entries: [
			{ selector: "main", patch: { width: 900, height: 500, hidden: true } },
		],
	};
	const home = {
		name: "ホーム",
		pattern: "/home",
		entries: [{ selector: "main", patch: { width: 1200, hidden: false } }],
	};
	expect(compose([site, home])?.entries).toEqual([
		{ selector: "main", patch: { width: 1200, height: 500, hidden: false } },
	]);
});

test("差分から共通の幅・類似要素のルールを除き、表示と高さだけを保存する", () => {
	const base: Layout<string> = new Map([
		[
			"item",
			{
				box: { width: 900 },
				hidden: true,
				collection: { widths: [{ selector: "p", width: 150 }] },
			},
		],
	]);
	const edit: Layout<string> = new Map([
		["item", { box: { height: 500 }, hidden: false }],
	]);
	expect(difference(overlay(base, edit), base)).toEqual(edit);
	expect(difference(base, base).size).toBe(0);
});

test("分割の一部が競合したときは下位のグループ全体を外し、独立した非表示は残す", () => {
	const split = {
		axis: "width" as const,
		gap: 0,
		parts: [
			{ tile: 1, weight: 1 },
			{ tile: 0, weight: 1 },
		],
	};
	const base: Layout<string> = new Map([
		["a", { flow: split, hidden: true }],
		["b", { group: "pair" }],
		["c", { group: "pair" }],
	]);
	const edit: Layout<string> = new Map([
		["c", { flow: split }],
		["d", {}],
	]);
	const result = overlay(base, edit);
	expect(result.get("a")).toEqual({ hidden: true });
	expect(result.get("b")?.group).toBeUndefined();
	expect(result.get("c")?.flow).toMatchObject({
		parts: [
			{ tile: 3, weight: 1 },
			{ tile: 2, weight: 1 },
		],
	});
	expect(difference(result, base)).toEqual(edit);
});

test("継承した非表示を明示的に表示し、上書き解除で非表示に戻す", () => {
	const base: Layout<string> = new Map([["side", { hidden: true }]]);
	const layer = { kind: "hidden" as const, nodes: ["side"] };
	const shown = inheritLayer(base, { base, layer });
	expect(shown.get("side")?.hidden).toBe(false);
	expect(inheritLayer(shown, { base, layer })).toEqual(base);
});

test("一覧は1レイヤーとして保存し、個別の配置を外すと共通の配置に戻る", () => {
	const grid = {
		selector: "article",
		mode: "grid" as const,
		direction: "vertical" as const,
		gap: 12,
		count: 2,
	};
	const masonry = { ...grid, mode: "masonry" as const, count: 3 };
	const widths = [{ selector: "figure", width: 240 }];

	const base: Layout<string> = new Map([
		["feed", { collection: { grid, widths } }],
	]);
	const edit: Layout<string> = new Map([
		["feed", { collection: { grid: masonry } }],
	]);
	const current = overlay(base, edit);

	expect(difference(current, base)).toEqual(edit);
	expect(current.get("feed")?.collection).toEqual({ grid: masonry, widths });
	expect(
		inheritLayer(current, { base, layer: { kind: "grid", nodes: ["feed"] } }),
	).toEqual(base);
	const active = compose([
		{
			name: "共通",
			pattern: "/*",
			entries: [{ selector: "#feed", patch: { grid, widths } }],
		},
	]);
	expect(active?.entries).toEqual([
		{ selector: "#feed", patch: { grid, widths } },
	]);
});
