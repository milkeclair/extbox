import type { Layout } from "../../layout/render/canvas";
import type { Gesture } from "./begin";

interface Completion {
	commit: (layout: Layout) => void;
	select: (items: HTMLElement[]) => void;
	cancel: boolean;
}
export function finish(
	gesture: Gesture,
	{ commit, select, cancel }: Completion,
) {
	if (gesture.kind === "move") {
		gesture.operation.invalidate();
	}

	if (cancel) {
		if (gesture.kind === "range") {
			select(gesture.items);
		}

		return;
	}

	if (
		(gesture.kind === "move" || gesture.kind === "resize") &&
		gesture.result
	) {
		commit(gesture.result);
	}
}
