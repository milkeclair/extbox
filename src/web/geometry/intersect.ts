type Edges = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

export function intersect(first: Edges, second: Edges) {
	const left = Math.max(first.left, second.left);
	const right = Math.min(first.right, second.right);
	const top = Math.max(first.top, second.top);
	const bottom = Math.min(first.bottom, second.bottom);

	if (right > left && bottom > top) {
		return { left, right, top, bottom };
	}
}
