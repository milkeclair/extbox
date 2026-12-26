import { expect, test } from "bun:test";
import { labelFrame } from "./labelFrame";

test("領域の名前からパス固有の部分を外し、前後の共通部分を使う", () => {
	expect(labelFrame("Bookletの編集履歴", "/%40booklet")).toBe(
		'[aria-label$="の編集履歴"]',
	);
	expect(labelFrame("編集対象 Booklet の履歴", "/booklet")).toBe(
		'[aria-label^="編集対象 "][aria-label$=" の履歴"]',
	);
});

test("固有名しか残らないラベルや曖昧な短い断片を使わない", () => {
	expect(labelFrame("Booklet", "/booklet")).toBeUndefined();
	expect(labelFrame("Booklet の", "/booklet")).toBeUndefined();
	expect(labelFrame("Booklet の履歴", "/booklet/履歴")).toBeUndefined();
});
