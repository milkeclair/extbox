import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ScopeSelect } from "./ScopeSelect";

test("同じ適用範囲のプリセットが複数あっても現在の編集先だけを選択する", () => {
	const first = { id: "first", name: "標準", pattern: "/*", entries: [] };
	const target = { ...first, id: "second", name: "ワイド" };
	const scope = {
		current: () => ({
			presets: [first, target],
			target,
			original: new Map(),
			base: new Map(),
		}),
		choose: () => {},
		showPresets: () => {},
	};
	const markup = renderToStaticMarkup(
		<ScopeSelect scope={scope} close={() => {}} />,
	);

	expect(markup.match(/<option[^>]*selected[^>]*>[^<]*/g)).toHaveLength(1);
	expect(markup).toMatch(/<option[^>]*selected[^>]*>ワイド/);
});
