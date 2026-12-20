import type { Layout } from "./canvas";

const historyLimit = 50;

export function history(initial: Layout) {
	const past: Layout[] = [];
	const future: Layout[] = [];
	const timeline = { current: initial };

	return {
		get current() {
			return timeline.current;
		},
		get canUndo() {
			return past.length > 0;
		},
		get canRedo() {
			return future.length > 0;
		},
		commit(next: Layout) {
			if (next === timeline.current) {
				return;
			}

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
