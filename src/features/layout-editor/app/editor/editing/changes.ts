import type { Layout, Patch } from "../../layout/render/canvas";
import type { history } from "./history";

interface ChangeOptions {
	items: HTMLElement[];
	edits: Pick<ReturnType<typeof history<HTMLElement>>, "current" | "commit">;
}

export function changes({ items, edits }: ChangeOptions, refresh: () => void) {
	function commit(next: Layout) {
		edits.commit(next);
		refresh();
	}

	function modify(
		patch: Pick<Patch, "hidden" | "group" | "scroll" | "locked">,
	) {
		if (!items.length) {
			return;
		}

		const next = new Map(edits.current);

		for (const item of items) {
			next.set(item, { ...next.get(item), ...patch });
		}

		commit(next);
	}

	function toggleGroup() {
		if (items.length >= 2) {
			modify({
				group: edits.current.get(items[0])?.group
					? undefined
					: crypto.getRandomValues(new Uint32Array(2)).join("-"),
			});
		}
	}

	return { commit, modify, toggleGroup };
}
