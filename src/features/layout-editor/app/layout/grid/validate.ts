import { isRecord } from "@extension/backup/record";
import { limits } from "./rule";

// セレクターは直下の項目を表す、一覧検出で生成する形式だけを受け付ける。
const item =
	/^[a-z][\w-]*(?:\.[\w-]+|\[(?:data-testid|role)="[\w-]+"\])?(?::has\([a-z][\w-]*\))?$/;

export function validateGrid(rule: unknown) {
	if (
		!isRecord(rule) ||
		typeof rule.selector !== "string" ||
		!item.test(rule.selector) ||
		(rule.mode !== "grid" && rule.mode !== "masonry") ||
		(rule.direction !== "horizontal" && rule.direction !== "vertical") ||
		typeof rule.count !== "number" ||
		typeof rule.gap !== "number" ||
		!Number.isInteger(rule.count) ||
		rule.count < 1 ||
		rule.count > limits.count ||
		!Number.isInteger(rule.gap) ||
		rule.gap < 0 ||
		rule.gap > limits.gap
	) {
		throw Error("グリッドの設定が不正です");
	}
}
