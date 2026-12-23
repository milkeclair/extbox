import { expect, test } from "bun:test";
import { history } from "./history";

test("戻した後の新規操作でやり直し履歴を破棄する", () => {
	const first = new Map([["block", { hidden: false }]]);
	const edits = history(first);
	edits.commit(new Map());
	edits.undo();
	expect(edits.current).toBe(first);
	expect(edits.available.redo).toBe(true);
	edits.commit(new Map(first));
	expect(edits.available.redo).toBe(true);
	edits.commit(new Map([["block", { hidden: true }]]));
	expect(edits.available.redo).toBe(false);
});
