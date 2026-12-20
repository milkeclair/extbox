import type { Layout } from "./canvas";

export function history(initial: Layout) {
	const past: Layout[] = [];
	const future: Layout[] = [];
	const state = { current: initial };
	return {
		get current() {
			return state.current;
		},
		get canUndo() {
			return past.length > 0;
		},
		get canRedo() {
			return future.length > 0;
		},
		commit(next: Layout) {
			if (next === state.current) {
				return;
			}
			past.push(state.current);
			if (past.length > 50) {
				past.shift();
			}
			future.length = 0;
			state.current = next;
		},
		undo() {
			const previous = past.pop();
			if (!previous) {
				return;
			}
			future.push(state.current);
			state.current = previous;
		},
		redo() {
			const next = future.pop();
			if (!next) {
				return;
			}
			past.push(state.current);
			state.current = next;
		},
	};
}
