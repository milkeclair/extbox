import { Highlight } from "@ui/layouts/overlay/Highlight";
import type { Layer } from "../../layout/layers/list";
import { removeLayer } from "../../layout/layers/remove";
import type { Surface } from "./components/surface";
import type { Layers } from "./layers";
import { targets } from "./targets";

export function layerPreview(
	display: Surface["display"],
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
		display("preview", <Highlight items={() => targets(entry)} />);
		active.end = () => {
			display("preview", null);
			restore?.();
		};
	}

	return { show, clear };
}
