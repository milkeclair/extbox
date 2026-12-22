import type { Mode } from "../../../editor/ui/mode";
import { trackGroups } from "./groups";
import { sharedSpan } from "./sharedSpan";

export function trackCandidates(path: HTMLElement[], axis: Mode) {
	const limit = axis === "column" ? innerHeight : innerWidth;
	const matches: HTMLElement[] = [];
	const best = { index: -1, span: 0 };

	for (const node of path) {
		const parent = node.parentElement;

		if (!parent) {
			continue;
		}

		const lines = trackGroups(parent, axis);
		const line = lines.find((entry) => entry.items.includes(node));

		if (!line) {
			continue;
		}

		const span = lines.reduce(
			(max, other) =>
				Math.max(
					max,
					sharedSpan({ current: line.box, other: other.box, axis, limit }),
				),
			0,
		);

		if (span <= 0) {
			continue;
		}

		matches.push(node);

		if (span > best.span) {
			best.span = span;
			best.index = matches.length - 1;
		}
	}

	return { path: matches, index: best.index };
}
