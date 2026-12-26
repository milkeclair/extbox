import type { Layer } from "../../layout/layers/list";
import { removeLayer } from "../../layout/layers/remove";
import type { Layout } from "../../layout/render/canvas";
import { difference } from "./difference";
import { overlay } from "./overlay";

export function inheritLayer<T>(
	layout: Layout<T>,
	{ base, layer }: { base: Layout<T>; layer: Layer<T> },
) {
	const own = difference(layout, base);
	const node = layer.nodes[0];

	if (
		layer.kind === "hidden" &&
		own.get(node)?.hidden === undefined &&
		base.get(node)?.hidden
	) {
		const visible = new Map(layout);
		visible.set(node, { ...layout.get(node), hidden: false });

		return visible;
	}

	return overlay(base, removeLayer(own, layer));
}
