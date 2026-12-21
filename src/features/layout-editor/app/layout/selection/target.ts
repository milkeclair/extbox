import type { Scope } from "../../editor/ui/mode";
import { detect } from "./detect";
import { tracksFor } from "./track/forMode";
import { measureTrack } from "./track/measure";
import { trackMembers } from "./track/members";

interface TargetOptions {
	host: Scope;
	items: HTMLElement[];
	managed: HTMLElement[];
}

export function dropTarget({ host, items, managed }: TargetOptions) {
	return ({ x, y }: { x: number; y: number }) => {
		const tracks = tracksFor(host);
		const hit = detect({ x, y, host, ignore: items });
		const node = tracks
			? hit.path[hit.index]
			: (hit.path
					.slice(0, hit.index + 1)
					.find((item) => managed.includes(item)) ??
				hit.path.find(
					(item) => item.parentElement === items[0].parentElement,
				) ??
				hit.path[hit.index]);

		if (!node) {
			return;
		}

		const group = trackMembers(host, node);
		const zone = measureTrack(group).box;

		return { node, group, zone, tracks };
	};
}
