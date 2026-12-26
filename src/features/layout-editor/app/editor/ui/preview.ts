import type { Layer } from "../../layout/layers/list";
import { removeLayer } from "../../layout/layers/remove";
import type { Layers } from "./layers";

import { targets } from "./targets";

function highlight(layer: HTMLElement, items: HTMLElement[]) {
	const overlay = document.createElement("div");
	overlay.id = "layerPreview";
	layer.append(overlay);
	const controller = new AbortController();

	function draw() {
		const boxes = items
			.filter((node) => node.getClientRects().length)
			.map((node) => node.getBoundingClientRect());
		overlay.replaceChildren(
			...boxes.map(({ x, y, width, height }) => {
				const mark = document.createElement("div");
				Object.assign(mark.style, {
					left: `${x}px`,
					top: `${y}px`,
					width: `${width}px`,
					height: `${height}px`,
				});

				return mark;
			}),
		);
	}
	draw();

	for (const event of ["scroll", "resize"]) {
		window.addEventListener(event, draw, {
			capture: true,
			signal: controller.signal,
		});
	}

	return () => {
		controller.abort();
		overlay.remove();
	};
}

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
		const remove = highlight(layer, targets(entry));
		active.end = () => {
			remove();
			restore?.();
		};
	}

	return { show, clear };
}
