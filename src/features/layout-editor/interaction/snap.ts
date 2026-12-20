import type { Box } from "../layout/geometry";

function align(start: number, length: number, edges: number[]) {
	const offsets = edges.flatMap((value) => [
		value - start,
		value - start - length,
	]);
	const nearest = offsets.reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b));
	return Math.abs(nearest) < 10 ? nearest : 0;
}

export function snap(box: Box, others: Box[]) {
	const x = [0, innerWidth, ...others.flatMap((b) => [b.x, b.x + b.width])];
	const y = [0, innerHeight, ...others.flatMap((b) => [b.y, b.y + b.height])];
	return { x: align(box.x, box.width, x), y: align(box.y, box.height, y) };
}
