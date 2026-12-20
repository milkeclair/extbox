import type { Box } from "../layout/geometry";

function align(start: number, length: number, edges: number[]) {
	const offsets = edges.flatMap((value) => [
		value - start,
		value - start - length,
	]);
	const nearest = offsets.reduce((nearestEdge, candidate) =>
		Math.abs(nearestEdge) < Math.abs(candidate) ? nearestEdge : candidate,
	);

	return Math.abs(nearest) < 10 ? nearest : 0;
}

export function snap(box: Box, others: Box[]) {
	const x = [
		0,
		innerWidth,
		...others.flatMap((candidate) => [
			candidate.x,
			candidate.x + candidate.width,
		]),
	];
	const y = [
		0,
		innerHeight,
		...others.flatMap((candidate) => [
			candidate.y,
			candidate.y + candidate.height,
		]),
	];

	return { x: align(box.x, box.width, x), y: align(box.y, box.height, y) };
}
