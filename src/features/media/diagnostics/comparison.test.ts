import { expect, test } from "bun:test";
import { comparison } from "./comparison";
import { headerFlags } from "./headers";

test("通信の比較はヘッダーの値に触れず、対象の名前だけを使う", () => {
	const headers = headerFlags([
		{
			name: "COokie",
			get value(): string {
				throw Error("認証情報を参照しています");
			},
		},
		{ name: "Authorization", value: "private" },
		{ name: "X-Private", value: "private" },
	]);

	expect(headers).toEqual(["cookie", "authorization"]);

	const rows = comparison({
		page: { status: 200, time: 0, headers },
		extbox: { status: 403, time: 1000, headers: [] },
	});

	expect(rows).toContainEqual(["HTTP", "200", "403"]);
	expect(rows).toContainEqual(["Cookie", "あり", "なし"]);
	expect(rows).toContainEqual(["Authorization", "あり", "なし"]);
});

test("通信が未観測の場合とヘッダーがない場合を区別する", () => {
	const rows = comparison({ extbox: { status: 403, time: 0 } });

	expect(rows).toContainEqual(["HTTP", "未観測", "403"]);
	expect(rows).toContainEqual(["Cookie", "不明", "不明"]);
});
