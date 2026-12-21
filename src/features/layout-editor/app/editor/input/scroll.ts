function* ancestors(node?: Element): Generator<HTMLElement> {
	if (!node || node === document.body || node === document.documentElement) {
		return;
	}

	if (node instanceof HTMLElement) {
		yield node;
	}

	yield* ancestors(node.parentElement ?? undefined);
}

const linePixels = 16;

function distance(event: WheelEvent) {
	if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
		return linePixels;
	}

	return event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? innerHeight : 1;
}

// 編集用の全面レイヤーがホイールを受け取るので、背後のスクロール領域を内側から探す。
export function scroll(event: WheelEvent, host: HTMLElement) {
	const first = document
		.elementsFromPoint(event.clientX, event.clientY)
		.find((node) => node !== host);
	const unit = distance(event);
	const dx = event.deltaX * unit;
	const dy = event.deltaY * unit;

	for (const node of ancestors(first)) {
		const style = getComputedStyle(node);
		const top = node.scrollTop;
		const left = node.scrollLeft;

		if (dy && /auto|scroll/.test(style.overflowY)) {
			node.scrollTop += dy;
		}

		if (dx && /auto|scroll/.test(style.overflowX)) {
			node.scrollLeft += dx;
		}

		if (node.scrollTop !== top || node.scrollLeft !== left) {
			event.preventDefault();

			return;
		}
	}
}
