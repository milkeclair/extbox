import { expect, test } from "bun:test";
import { type Branch, compose } from "../flow/compose";
import { rectangles } from "../flow/rectangles";
import { move, type Position } from "./move";

const boxes = [
	{ x: 0, y: 0, width: 760, height: 400 },
	{ x: 0, y: 400, width: 760, height: 200 },
	{ x: 780, y: 0, width: 340, height: 420 },
	{ x: 780, y: 420, width: 340, height: 1180 },
];
const [video, summary, chat, list] = boxes.map((box, tile) => ({ box, tile }));

function group(children: Branch[]) {
	const branch = compose(children);

	if (!branch) {
		throw Error("配置を作成できません");
	}

	return branch;
}

function place(source: number, position: Position) {
	const columns = group([group([video, summary]), group([chat, list])]);
	const next = move(columns.tile, {
		source,
		target: chat.tile,
		measure: (index) => boxes[index],
		position,
	});

	if (next === undefined) {
		throw Error("配置を変更できません");
	}

	return new Map(rectangles(next, columns.box));
}

test("長さの異なる列の上段だけ交換し、下段の位置と寸法を保つ", () => {
	const result = place(video.tile, "center");
	expect(result.get(video.tile)).toEqual(chat.box);
	expect(result.get(chat.tile)).toEqual(video.box);
	expect(result.get(summary.tile)).toEqual(summary.box);
	expect(result.get(list.tile)).toEqual(list.box);
});

test("隣の列の上段直下への挿入で、上段を保ったまま下段を押し下げる", () => {
	const result = place(summary.tile, "bottom");
	const inserted = result.get(summary.tile);
	const rest = result.get(list.tile);

	if (!inserted || !rest) {
		throw Error("下段がありません");
	}

	expect(result.get(chat.tile)).toEqual(chat.box);
	expect(inserted.height).toBe(summary.box.height);
	expect(inserted.x).toBe(chat.box.x);
	expect(inserted.y).toBe(chat.box.height);
	expect(rest.y).toBeGreaterThanOrEqual(inserted.y + inserted.height);
});

test("長い列の上に挿入しても小さなブロックを半分まで引き伸ばさない", () => {
	const result = place(summary.tile, "top");

	expect(result.get(summary.tile)?.height).toBe(summary.box.height);
});

test("下段が狭ければ下段を潰さず指定した枠を分割する", () => {
	const short = { ...list, box: { ...list.box, height: 180 } };
	const columns = group([group([video, summary]), group([chat, short])]);
	const next = move(columns.tile, {
		source: 0,
		target: chat.tile,
		position: "bottom",
		measure: (index) => (index === short.tile ? short.box : boxes[index]),
	});

	if (next === undefined) {
		throw Error("挿入できません");
	}

	const result = new Map(rectangles(next, columns.box));

	expect(result.get(short.tile)).toEqual(short.box);
	expect(result.get(video.tile)?.height).toBeGreaterThan(short.box.height);
});
