interface KeyActions {
	busy: () => boolean;
	escape: () => void;
	history: (direction: "redo" | "undo") => void;
	group: () => void;
	hide: () => void;
}

export function bindKeyboard(shadow: Node, actions: KeyActions) {
	shadow.addEventListener("keydown", (event) => {
		if (!(event instanceof KeyboardEvent)) {
			return;
		}

		event.stopPropagation();

		if (event.isComposing) {
			return;
		}

		if (event.key === "Escape") {
			event.preventDefault();
			actions.escape();

			return;
		}

		const field = event.target;

		if (
			actions.busy() ||
			field instanceof HTMLInputElement ||
			field instanceof HTMLSelectElement ||
			field instanceof HTMLTextAreaElement ||
			(field instanceof HTMLElement && field.isContentEditable)
		) {
			return;
		}

		shortcut(event, actions);
	});
}

function shortcut(event: KeyboardEvent, actions: KeyActions) {
	const key = event.key.toLowerCase();

	if (event.ctrlKey || event.metaKey) {
		if (key === "z") {
			event.preventDefault();
			actions.history(event.shiftKey ? "redo" : "undo");
		}

		if (key === "g") {
			event.preventDefault();
			actions.group();
		}
	} else if (key === "delete" || key === "backspace") {
		event.preventDefault();
		actions.hide();
	}
}
