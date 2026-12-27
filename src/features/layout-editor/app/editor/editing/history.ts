import type { Layout } from "../../layout/render/canvas";

const historyLimit = 50;

export function history<ElementType = HTMLElement>(
	initial: Layout<ElementType>,
	inherit?: (previous: Layout<ElementType>, next: Layout<ElementType>) => void,
) {
	const past: Layout<ElementType>[] = [];
	const future: Layout<ElementType>[] = [];
	const timeline = { current: initial };

	return {
		get current() {
			return timeline.current;
		},
		get available() {
			return { undo: past.length > 0, redo: future.length > 0 };
		},
		commit(next: Layout<ElementType>, mode?: "switch") {
			if (!mode && sameLayout(next, timeline.current)) {
				return;
			}

			inherit?.(timeline.current, next);
			past.push(timeline.current);

			if (past.length > historyLimit) {
				past.shift();
			}

			future.length = 0;
			timeline.current = next;
		},
		undo() {
			const previous = past.pop();

			if (!previous) {
				return;
			}

			future.push(timeline.current);
			timeline.current = previous;
		},
		redo() {
			const next = future.pop();

			if (!next) {
				return;
			}

			past.push(timeline.current);
			timeline.current = next;
		},
	};
}

function sameLayout<T>(next: Layout<T>, current: Layout<T>) {
	if (next === current) {
		return true;
	}

	if (next.size !== current.size) {
		return false;
	}

	// フローの葉はMapの順番で要素を参照する。
	const entries = current.entries();

	for (const [node, patch] of next) {
		const entry = entries.next().value;

		if (!entry || entry[0] !== node) {
			return false;
		}

		if (
			entry[1] !== patch &&
			(entry[1].collection?.widths !== patch.collection?.widths ||
				JSON.stringify(entry[1]) !== JSON.stringify(patch))
		) {
			return false;
		}
	}

	return true;
}
