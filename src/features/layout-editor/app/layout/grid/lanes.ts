import { type GridRule, limits } from "./rule";

export function lanes(
	width: number,
	rule: Pick<GridRule, "count" | "gap" | "direction">,
) {
	if (rule.direction === "horizontal") {
		return rule.count;
	}

	const capacity = Math.floor(
		(width + rule.gap) / (limits.minWidth + rule.gap),
	);

	return Math.max(1, Math.min(rule.count, capacity));
}
