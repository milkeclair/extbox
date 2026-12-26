import type { openEditor } from "../editor/open";
import { canvas, type Layout } from "../layout/render/canvas";
import type { ActivePreset } from "../presets/snapshot/compose";

type Phase =
	| { kind: "viewing" | "stopped" }
	| { kind: "editing" | "saving"; close: ReturnType<typeof openEditor> }
	| { kind: "fullscreen"; paused: Layout };

export interface Session {
	phase: Phase;
	view: ReturnType<typeof canvas>;
	preset?: ActivePreset;
	requests: {
		request: () => () => boolean;
		invalidate: () => void;
		stopRetry?: () => void;
		reset: () => void;
	};
}

export function createSession(signal: AbortSignal) {
	const view = canvas();
	const requestState = { generation: 0, url: location.href };
	function invalidate() {
		requestState.generation++;
		session.requests.stopRetry?.();
		session.requests.stopRetry = undefined;
	}

	function request() {
		invalidate();
		const { generation, url } = requestState;

		return () =>
			!signal.aborted &&
			generation === requestState.generation &&
			url === location.href;
	}

	function reset() {
		invalidate();

		if ("close" in session.phase) {
			session.phase.close(true);
		}

		session.preset = undefined;
		session.phase = document.fullscreenElement
			? { kind: "fullscreen", paused: new Map() }
			: { kind: "viewing" };
		view.apply(new Map());
	}
	const session: Session = {
		phase: { kind: "viewing" },
		view,
		requests: { request, invalidate, reset },
	};

	return { session, requestState };
}
