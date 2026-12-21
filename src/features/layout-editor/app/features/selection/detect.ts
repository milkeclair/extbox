import { ancestors } from "../dom/ancestors";
import { elementCandidates } from "./element/candidates";
import { trackCandidates } from "./track/candidates";
import { trackMode } from "./track/mode";

const minWidth = 32;
const minHeight = 20;
interface DetectOptions {
	x: number;
	y: number;
	host: HTMLElement;
	ignore?: HTMLElement[];
}

export function detect({ x, y, host, ignore = [] }: DetectOptions) {
	const first = document
		.elementsFromPoint(x, y)
		.find(
			(el) => el !== host && !ignore.some((ignored) => ignored.contains(el)),
		);
	const path: HTMLElement[] = [];

	for (const node of ancestors(first)) {
		if (ignore.some((ignored) => node.contains(ignored))) {
			continue;
		}

		const rect = node.getBoundingClientRect();

		if (
			rect.width < minWidth ||
			rect.height < minHeight ||
			(rect.width >= innerWidth && rect.height >= innerHeight)
		) {
			continue;
		}

		path.push(node);
	}

	const axis = trackMode(host);

	if (axis) {
		return trackCandidates(path, axis);
	}

	return elementCandidates(path);
}
