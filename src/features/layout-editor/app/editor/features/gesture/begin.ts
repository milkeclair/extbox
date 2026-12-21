import type { Layout } from "../../../layout/canvas";
import type { drag } from "../../../layout/drag";
import type { choose } from "../../../layout/selection/choose";

type Point = Pick<PointerEvent, "clientX" | "clientY">;
type Intent =
	{ kind: "resize"; edge: string } | { kind: "move" } | { kind: "range" };
interface Origin {
	start: Point;
	items: HTMLElement[];
}
export type Gesture =
	| { kind: "idle" }
	| (Origin & { kind: "pending"; intent: Intent })
	| (Origin & {
			kind: "range";
			box: Pick<DOMRect, "x" | "y" | "right" | "bottom">;
	  })
	| (Origin & {
			kind: "move" | "resize";
			operation: ReturnType<typeof drag>;
			result?: Layout;
	  });

interface BeginOptions {
	start: Point;
	edge?: string;
	items: HTMLElement[];
	choice: ReturnType<typeof choose>;
	locked: boolean;
}
export function begin({
	start,
	edge,
	items,
	choice,
	locked,
}: BeginOptions): Gesture {
	if (choice.toggle) {
		return { kind: "idle" };
	}

	if (choice.range) {
		return { kind: "pending", items, start, intent: { kind: "range" } };
	}

	const intent: Intent = edge ? { kind: "resize", edge } : { kind: "move" };

	if (locked || !items.length) {
		return { kind: "idle" };
	}

	return { kind: "pending", intent, items, start };
}
