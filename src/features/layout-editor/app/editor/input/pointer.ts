interface Handlers {
	start: (event: PointerEvent) => boolean;
	move: (event: PointerEvent) => void;
	finish: (mode: "commit" | "cancel") => void;
}

export function bindPointer(layer: HTMLElement, handlers: Handlers) {
	const capture: { id?: number; frame?: number } = {};

	function end(shouldCancel: boolean) {
		if (capture.frame !== undefined) {
			cancelAnimationFrame(capture.frame);
			capture.frame = undefined;
		}

		const { id } = capture;

		if (id === undefined) {
			return false;
		}

		capture.id = undefined;

		if (layer.hasPointerCapture(id)) {
			layer.releasePointerCapture(id);
		}

		handlers.finish(shouldCancel ? "cancel" : "commit");

		return true;
	}

	layer.onpointerdown = (event) => {
		if (event.button !== 0 || capture.id !== undefined) {
			return;
		}

		event.preventDefault();
		layer.focus({ preventScroll: true });

		if (handlers.start(event)) {
			capture.id = event.pointerId;
			layer.setPointerCapture(event.pointerId);
		}
	};
	layer.onpointermove = (event) => {
		if (capture.frame !== undefined) {
			cancelAnimationFrame(capture.frame);
		}

		capture.frame = requestAnimationFrame(() => handlers.move(event));
	};
	layer.onpointerup = (event) => {
		if (event.pointerId !== capture.id) {
			return;
		}

		handlers.move(event);
		end(false);
	};

	return {
		end,
		get busy() {
			return capture.id !== undefined;
		},
	};
}
