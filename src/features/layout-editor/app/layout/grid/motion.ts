interface Range {
	start: number;
	end: number;
	span: number;
	packed: number;
	inset: number;
}

interface Anchor {
	top: number;
	shift?: number;
	bottom?: number;
}

// 次の項目が届くまでは、今ある項目を画面の端に残す。
function boundary(
	{ top, height, bottom }: { top: number; height: number; bottom?: number },
	{ start, end, span, inset }: Range,
) {
	if (end - start <= height || span >= end - start) {
		return start;
	}

	if (top <= start) {
		return Math.max(0, top - inset);
	}

	if (top + height >= end) {
		return Math.min(top + height, bottom ?? end) - span;
	}
}

// 仮想リストは画面外の項目を入れ替える。描画範囲の余白ではなく、
// 元の項目が一列分進む距離と、詰めた後の一行の高さから移動量を求める。
export function motion(range: Range, anchor: Anchor) {
	const { start, end, span, packed, inset } = range;
	const distance = end - start;
	const speed = Math.max(0, 1 - packed / distance);
	const atEnd = anchor.bottom !== undefined && end >= anchor.bottom;

	return (top: number, height: number) => {
		const travel = distance - height;
		const edge = boundary({ top, height, bottom: anchor.bottom }, range);

		if (edge !== undefined) {
			return edge;
		}

		const limit = end - height;
		const bottom = end - span;

		const project = (offset: number) =>
			start +
			(Math.min(travel, Math.max(0, offset - start)) * (distance - span)) /
				travel;

		if (span <= height) {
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
		if (atEnd && delta > 0) {
			return base + (delta * (bottom - base)) / (limit - origin);
		}

		const position = base + delta * speed;

		return Math.max(
			top + height - span,
			Math.min(Math.max(0, top - inset), position),
		);
	};
}
