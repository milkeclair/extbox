import type { Box } from "../../geometry/snapshot";
import type { Strip } from "./arrange";

export function divide(strip: Strip, box: Box) {
	const { axis, parts, gap } = strip;
	const start = axis === "width" ? "x" : "y";
	const available = box[axis] - gap * (parts.length - 1);
	const sum = parts.reduce((total, part) => total + part.weight, 0);
	const cursor = { offset: box[start] };

	return parts.map(({ tile, weight, heightRatio }) => {
		const length = (available * weight) / sum;
		const area = { ...box, [start]: cursor.offset, [axis]: length };

		if (heightRatio !== undefined) {
			area.height = box.height * heightRatio;
		}

		cursor.offset += length + gap;

		return { tile, area };
	});
}
