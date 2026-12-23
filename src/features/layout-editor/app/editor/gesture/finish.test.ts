import { expect, test } from "bun:test";
import type { Layout } from "../../layout/render/canvas";
import type { Gesture } from "./begin";
import { finish } from "./finish";

test("取り消したプレビューを履歴に追加せず、確定時だけ最後の配置を渡す", () => {
	const result: Layout = new Map();
	const committed: Layout[] = [];
	const gesture: Gesture = {
		kind: "move",
		start: { clientX: 0, clientY: 0 },
		items: [],
		operation: { invalidate: () => {}, move: () => ({ result, label: "" }) },
		result,
	};
	const actions = {
		commit: (layout: Layout) => committed.push(layout),
		select: () => {},
	};
	finish(gesture, { ...actions, cancel: true });
	expect(committed).toHaveLength(0);
	finish(gesture, { ...actions, cancel: false });
	expect(committed).toEqual([result]);
});
