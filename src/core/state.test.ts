import { expect, test } from "bun:test";

import { defaults, parse } from "./storage/sync";

test("同期設定を復元する", () => expect(parse(defaults())).toEqual(defaults()));
test("不正なインポートを拒否する", () => {
	for (const value of [null, [], { menus: 1 }, { unknown: false }])
		expect(() => parse(value)).toThrow();
});
