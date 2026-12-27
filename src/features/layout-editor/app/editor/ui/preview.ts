import type { Layer } from "../../layout/layers/list";
import { removeLayer } from "../../layout/layers/remove";
import { highlight } from "./highlight";
import type { Layers } from "./layers";

import { targets } from "./targets";

export function layerPreview(
	layer: HTMLElement,
	{ current, preview }: Pick<Layers, "current" | "preview">,
) {
	const active: { end?: () => void } = {};

	function clear() {
		active.end?.();
		active.end = undefined;
	}

	function show(entry: Layer<HTMLElement>) {
		clear();
		const restore =
			entry.kind === "hidden" && current.get(entry.nodes[0])?.hidden
				? preview(removeLayer(current, entry))
				: undefined;
		const remove = highlight(layer, () => targets(entry));
		active.end = () => {
			remove();
			restore?.();
		};
	}

	return { show, clear };
}
