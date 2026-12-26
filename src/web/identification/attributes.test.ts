import { expect, test } from "bun:test";
import { attributes } from "./attributes";

test("操作の識別子を残し、ページ名や一時識別子、用途不明の値を除く", () => {
	const node = {
		attributes: [
			{ name: "data-action", value: "save-file" },
			{ name: "data-ui-target", value: "open-panel" },
			{ name: "data-test-id", value: "open-booklet" },
			{ name: "data-command", value: "item-123456" },
			{ name: "data-hook", value: "item-f09cab89beef" },
			{ name: "data-value", value: "draft" },
		],
	};

	expect([...attributes(node, "/a/Booklet")]).toEqual([
		'[data-action="save-file"]',
		'[data-ui-target="open-panel"]',
	]);
});
