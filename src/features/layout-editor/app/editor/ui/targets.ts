import { peers } from "@web/similarity/peers";
import type { Layer } from "../../layout/layers/list";

export function targets({ nodes, rule }: Layer<HTMLElement>) {
	if (!rule) {
		return nodes;
	}

	return [...peers(nodes[0], rule)].filter((node) => !rule.excluded?.has(node));
}
