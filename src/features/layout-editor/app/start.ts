import { watch } from "@web/navigation/watch";
import { listenPresets } from "./presets/listen";
import { retryRestore } from "./presets/retry";
import { restorePreset } from "./presets/snapshot/restore";
import { action } from "./session/actions";
import { createSession, type Session } from "./session/create";
import { lifetime } from "./session/lifetime";
import { restore } from "./session/restore";

function resolve(session: Session, { isRetry = false } = {}) {
	if (session.phase.kind !== "viewing" || !session.preset) {
		return;
	}

	try {
		const result = restorePreset(session.preset);

		if (
			isRetry &&
			result?.size === session.view.layout.size &&
			[...result.keys()].every((node) => session.view.layout.has(node))
		) {
			return;
		}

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
		if (!valid() || !session.preset) {
			return true;
		}

		resolve(session, { isRetry: true });

		return (
			!session.preset ||
			session.view.layout.size === session.preset.entries.length
		);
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
			(session.preset && session.preset.entries.length !== view.layout.size) ||
			[...view.layout.keys()].some((node) => !node.isConnected)
		) {
			resolve(session, { isRetry: true });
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
