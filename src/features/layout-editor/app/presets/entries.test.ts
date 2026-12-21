import { expect, test } from "bun:test";
import type { Layout, Patch } from "../layout/canvas";
import { savedEntries } from "./entries";

const flow = {
	axis: "width",
	gap: 0,
	parts: [
		{ tile: 1, weight: 1 },
		{ tile: 2, weight: 1 },
	],
} as const;

function example(): Layout<string> {
	return new Map<string, Patch>([
		["post", { box: { width: 320 } }],
		["left", { flow: { ...flow, parts: [...flow.parts] } }],
		["right", {}],
		[
			"feed",
			{
				widths: [
					{ selector: "article > figure", width: 320, excluded: new Set() },
				],
			},
		],
	]);
}

test("個別に識別できない投稿を除き、残る分割の参照先を詰め直す", () => {
	const entries = savedEntries(example(), (node) =>
		node === "post" ? undefined : node,
	);

	expect(entries.map((entry) => entry.selector)).toEqual([
		"left",
		"right",
		"feed",
	]);
	expect(entries[0].patch.flow).toEqual({
		...flow,
		parts: [
			{ tile: 0, weight: 1 },
			{ tile: 1, weight: 1 },
		],
	});
	expect(entries[2].patch.widths).toEqual([
		{ selector: "article > figure", width: 320 },
	]);
});

test("連動する一方が失われたとき、その分割だけを保存から外す", () => {
	const entries = savedEntries(example(), (node) =>
		node === "right" ? undefined : node,
	);

	expect(entries.map((entry) => entry.selector)).toEqual(["post", "feed"]);
});
