import type { drag } from "../../../layout/drag";
import type { Gesture } from "./begin";

const threshold = 5;
interface Options {
	point: Pick<PointerEvent, "clientX" | "clientY">;
	create: (edge?: string) => ReturnType<typeof drag>;
}
export function update(gesture: Gesture, { point, create }: Options): Gesture {
	if (gesture.kind === "range") {
		return { ...gesture, box: rectangle(gesture.start, point) };
	}

	if (gesture.kind !== "pending") {
		return gesture;
	}

	const { start, items, intent } = gesture;

	if (
		Math.hypot(point.clientX - start.clientX, point.clientY - start.clientY) <
		threshold
	) {
		return gesture;
	}

	if (intent.kind === "range") {
		return { kind: "range", items, start, box: rectangle(start, point) };
	}

	const operation = create(intent.kind === "resize" ? intent.edge : undefined);

	return { kind: intent.kind, items, start, operation };
}

function rectangle(start: Options["point"], point: Options["point"]) {
	return {
		x: Math.min(point.clientX, start.clientX),
		y: Math.min(point.clientY, start.clientY),
		right: Math.max(point.clientX, start.clientX),
		bottom: Math.max(point.clientY, start.clientY),
	};
}
