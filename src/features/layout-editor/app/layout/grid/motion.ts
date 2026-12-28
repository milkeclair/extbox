interface Range {
	start: number;
	end: number;
	span: number;
	packed: number;
}

interface Anchor {
	top: number;
	shift?: number;
	bottom?: number;
}

// 仮想リストは画面外の項目を入れ替える。描画範囲の余白ではなく、
// 元の項目が一列分進む距離と、詰めた後の一行の高さから移動量を求める。
export function motion({ start, end, span, packed }: Range, anchor: Anchor) {
	const distance = end - start;
	const speed = Math.max(0, 1 - packed / distance);

	return (top: number, height: number) => {
		const travel = distance - height;

		if (travel <= 0 || span >= distance) {
			return start;
		}

		const limit = end - height;
		const bottom = end - span;

		const project = (offset: number) =>
			start +
			(Math.min(travel, Math.max(0, offset - start)) * (distance - span)) /
				travel;

		if (top <= start || top >= limit || span <= height) {
			return project(top);
		}

		const base = anchor.shift ?? project(anchor.top);
		const origin =
			anchor.shift === undefined
				? Math.min(limit, Math.max(start, anchor.top))
				: anchor.top;
		const delta = top - origin;

		if (start === 0 && delta < 0) {
			return (base * top) / origin;
		}

		// 末尾では次の項目が追加されないため、最後の行まで残りの距離を配分する。
		if (anchor.bottom !== undefined && end >= anchor.bottom && delta > 0) {
			return base + (delta * (bottom - base)) / (limit - origin);
		}

		const position = base + delta * speed;

		return Math.max(top + height - span, Math.min(top, position));
	};
}
