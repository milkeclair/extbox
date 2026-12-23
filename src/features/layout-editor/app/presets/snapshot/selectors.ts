import type { Layout } from "../../layout/render/canvas";
import { linked } from "./linked";

export function entrySelectors<T>(
	layout: Layout<T>,
	identify: (node: T) => string | undefined,
) {
	return linked([...layout.values()], [...layout.keys()].map(identify));
}
