import { type GridRule, limits } from "./rule";

// セレクターは直下の項目を表す、一覧検出で生成する形式だけを受け付ける。
const item =
	/^[a-z][\w-]*(?:\.[\w-]+|\[(?:data-testid|role)="[\w-]+"\])?(?::has\([a-z][\w-]*\))?$/;

export function validateGrid(rule: GridRule) {
	if (
		!rule ||
		!item.test(rule.selector) ||
		typeof rule.selector !== "string" ||
		!["grid", "masonry"].includes(rule.mode) ||
		!["horizontal", "vertical"].includes(rule.direction) ||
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
