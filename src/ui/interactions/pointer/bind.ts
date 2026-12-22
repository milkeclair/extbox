interface Handlers {
	start: (event: PointerEvent) => boolean;
	move: (event: PointerEvent) => void;
	finish: (mode: "commit" | "cancel") => void;
}

export function bindPointer(layer: HTMLElement, handlers: Handlers) {
	const { capture, clearFrame, end } = pointerCapture(layer, handlers.finish);

	layer.onpointerdown = (event) => {
		if (!event.isPrimary || event.button !== 0 || capture.id !== undefined) {
			return;
		}

		clearFrame();
		event.preventDefault();
		layer.focus({ preventScroll: true });

		if (handlers.start(event)) {
			capture.id = event.pointerId;
			layer.setPointerCapture(event.pointerId);
		}
	};
	layer.onpointermove = (event) => {
		if (
			!event.isPrimary ||
			(capture.id !== undefined && capture.id !== event.pointerId)
		) {
			return;
		}

		clearFrame();

		capture.frame = requestAnimationFrame(() => {
			capture.frame = undefined;
			handlers.move(event);
		});
	};
	layer.onpointercancel = layer.onlostpointercapture = (event) => {
		if (event.pointerId === capture.id) {
			end(true);
		}
	};
	layer.onpointerup = (event) => {
		if (event.pointerId !== capture.id) {
			return;
		}

		clearFrame();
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

function pointerCapture(layer: HTMLElement, finish: Handlers["finish"]) {
	const capture: { id?: number; frame?: number } = {};

	function clearFrame() {
		if (capture.frame !== undefined) {
			cancelAnimationFrame(capture.frame);
			capture.frame = undefined;
		}
	}

	function end(shouldCancel: boolean) {
		clearFrame();
		const { id } = capture;

		if (id === undefined) {
			return false;
		}

		capture.id = undefined;

		finish(shouldCancel ? "cancel" : "commit");

		if (layer.hasPointerCapture(id)) {
			layer.releasePointerCapture(id);
		}

		return true;
	}

	return { capture, clearFrame, end };
}
