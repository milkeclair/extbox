interface WheelActions {
	scroll: (event: WheelEvent) => void;
	step?: (event: WheelEvent) => void;
}

export function bindWheel(layer: HTMLElement, actions: WheelActions) {
	layer.onwheel = (event) => {
		if (event.ctrlKey || event.metaKey) {
			return;
		}

		if (!event.altKey) {
			actions.scroll(event);

			return;
		}

		event.preventDefault();
		event.stopPropagation();
		actions.step?.(event);
	};
}
