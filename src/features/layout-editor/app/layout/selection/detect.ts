import { ancestors } from "@web/dom/traversal/ancestors";
import type { Scope } from "../../editor/ui/mode";
import { elementCandidates } from "./element/candidates";
import { selectable } from "./element/selectable";
import { trackCandidates } from "./track/candidates";

interface DetectOptions {
	x: number;
	y: number;
	host: Scope;
	ignore?: HTMLElement[];
}

export function detect({ x, y, host, ignore = [] }: DetectOptions) {
	const first = document
		.elementsFromPoint(x, y)
		.find(
			(el) =>
				el !== host.element && !ignore.some((ignored) => ignored.contains(el)),
		);
	const path: HTMLElement[] = [];

	for (const node of ancestors(first)) {
		if (ignore.some((ignored) => node.contains(ignored))) {
			continue;
		}

		const rect = node.getBoundingClientRect();

		if (selectable(rect)) {
			path.push(node);
		}
	}

	const axis = host.mode;

	if (axis) {
		return trackCandidates(path, axis);
	}

	return elementCandidates(path);
}
