import { watch } from "@web/navigation/watch";
import { action } from "./actions";
import type { openEditor } from "./editor/open";
import { canvas, type Layout } from "./layout/canvas";
import { lifetime } from "./lifetime";
import type { Preset } from "./presets/capture";
import { listenPresets } from "./presets/listen";
import { restorePreset } from "./presets/restore";
import { retryRestore } from "./presets/retry";
import { restore } from "./restore";

type Phase =
	| { kind: "viewing" | "stopped" }
	| { kind: "editing" | "saving"; close: ReturnType<typeof openEditor> }
	| { kind: "fullscreen"; paused: Layout };

export interface Session {
	phase: Phase;
	view: ReturnType<typeof canvas>;
	last?: HTMLElement;
	preset?: Preset;
	requests: {
		request: () => () => boolean;
		invalidate: () => void;
		reset: () => void;
	};
}

function resolve(session: Pick<Session, "phase" | "view" | "preset">) {
	if (session.phase.kind !== "viewing" || !session.preset) {
		return;
	}

	try {
		const result = restorePreset(session.preset);

		if (result && !session.view.apply(result)) {
			session.preset = undefined;
		}
	} catch {
		session.preset = undefined;
	}
}

async function load(session: Session) {
	const valid = session.requests.request();
	const preset = await restore(valid);

	if (!valid()) {
		return;
	}

	session.preset = preset;
	retryRestore(() => {
		if (!valid() || !session.preset || session.view.layout.size) {
			return true;
		}

		resolve(session);

		return !session.preset || session.view.layout.size > 0;
	});
}

function fullscreen(session: Session) {
	const { phase, view } = session;
	session.requests.invalidate();

	if (document.fullscreenElement) {
		if (phase.kind === "fullscreen") {
			return;
		}

		if ("close" in phase) {
			phase.close(false);
		}

		session.phase = { kind: "fullscreen", paused: view.layout };
		view.apply(new Map());
	} else if (phase.kind === "fullscreen") {
		session.phase = { kind: "viewing" };

		if (
			phase.paused.size &&
			[...phase.paused.keys()].every((node) => node.isConnected)
		) {
			view.apply(phase.paused);
		} else {
			resolve(session);
		}
	}
}

function createSession(signal: AbortSignal) {
	const view = canvas();
	const requestState = { generation: 0, url: location.href };
	function invalidate() {
		requestState.generation++;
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
		session.last = undefined;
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

export function start(marker: symbol) {
	const controller = new AbortController();
	const { signal } = controller;
	const { session, requestState } = createSession(signal);
	const {
		view,
		requests: { reset, invalidate },
	} = session;
	function stop() {
		if (signal.aborted) {
			return;
		}

		controller.abort();
		reset();
		session.phase = { kind: "stopped" };
		Reflect.deleteProperty(globalThis, marker);
	}

	function reload() {
		requestState.url = location.href;
		reset();
		void load(session).catch(() => undefined);
	}

	function check() {
		if (location.href !== requestState.url) {
			return reload();
		}

		if (
			!view.layout.size ||
			[...view.layout.keys()].some((node) => !node.isConnected)
		) {
			resolve(session);
		}
	}
	listenPresets(session, signal);
	lifetime({ action: (name) => action(session, name), stop, reset, signal });
	watch({
		signal,
		check,
		fullscreen: () => fullscreen(session),
		resize: () => {
			if (session.phase.kind === "viewing" && session.preset) {
				resolve(session);
			} else if (view.layout.size) {
				view.apply(view.layout);
			}
		},
		hide: (isPersisted) => {
			if (!isPersisted) {
				return stop();
			}

			invalidate();

			if ("close" in session.phase) {
				session.phase.close(false);
			}
		},
	});
	reload();
}
