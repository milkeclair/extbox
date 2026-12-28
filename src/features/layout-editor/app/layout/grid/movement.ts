interface Position {
	track: number;
	offset: number;
}

export interface Saved extends Position {
	size: number;
}

export function movement() {
	const last = { top: 0, moved: 0 };

	function record(top: number, moved: number) {
		last.top = top;
		last.moved = moved;

		return moved;
	}

	// 上に戻るときは、上端から一部だけ見えている項目も基準にする。
	function reference(item: Saved, top: number) {
		const edge = top < last.top ? item.offset + item.size : item.offset;

		return {
			track: item.track,
			offset: item.offset,
			visible: edge >= last.top - last.moved,
		};
	}

	return { last, record, reference };
}
