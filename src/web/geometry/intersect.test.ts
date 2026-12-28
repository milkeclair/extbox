import { expect, test } from "bun:test";
import { intersect } from "./intersect";

const viewport = { left: 10, right: 760, top: 40, bottom: 600 };

test("横スクロールと内側の縦スクロールの両方で見える部分を返す", () => {
	const list = intersect(viewport, {
		left: 30,
		right: 540,
		top: 0,
		bottom: 900,
	});

	if (!list) {
		throw Error("一覧が見つかりません");
	}

	expect(
		intersect(list, { left: 480, right: 910, top: -10, bottom: 300 }),
	).toEqual({ left: 480, right: 540, top: 40, bottom: 300 });
	expect(
		intersect(list, { left: -120, right: 120, top: 480, bottom: 770 }),
	).toEqual({ left: 30, right: 120, top: 480, bottom: 600 });
});

test("完全に隠れた項目と端だけが接する項目には枠を描かない", () => {
	expect(
		intersect(viewport, { left: 760, right: 900, top: 80, bottom: 180 }),
	).toBeUndefined();
	expect(
		intersect(viewport, { left: 80, right: 160, top: 700, bottom: 800 }),
	).toBeUndefined();
});
