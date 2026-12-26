import { matchesScope } from "@web/navigation/path";
import { watch } from "@web/navigation/watch";
import { listenPresets } from "./presets/listen";
import { retryRestore } from "./presets/retry";
import { compose } from "./presets/snapshot/compose";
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
	const preset = await restore(valid).catch(() => undefined);

	if (!valid()) {
		return;
	}

	if (
		session.preset &&
		JSON.stringify(preset) !== JSON.stringify(session.preset)
	) {
		session.view.apply(new Map());
	}

	session.preset = preset;
	session.requests.stopRetry = retryRestore(preset?.entries, () => {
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

function navigation({
	session,
	requestState,
}: ReturnType<typeof createSession>) {
	const {
		view,
		requests: { reset },
	} = session;

	function reload() {
		requestState.url = location.href;
		const { phase, preset } = session;

		// ページ固有の上書きだけを外し、移動先にも一致する共通部分はそのまま使う。
		const remaining = preset?.sources.filter((item) =>
			matchesScope(item.pattern, location.pathname),
		);

		if (phase.kind === "viewing" && preset && remaining?.length) {
			const unchanged = remaining.length === preset.sources.length;

			if (!unchanged) {
				session.preset = compose(remaining);
				view.apply(new Map());
			}

			resolve(session, { isRetry: unchanged });
		} else {
			reset();
		}

		void load(session);
	}

	function check(reason?: "mutation") {
		if (location.href !== requestState.url) {
			return reload();
		}

		if (!session.preset || session.phase.kind !== "viewing") {
			return;
		}

		const incomplete = session.preset.entries.length !== view.layout.size;
		const detached = [...view.layout.keys()].some((node) => !node.isConnected);

		if (detached || (incomplete && !reason)) {
			resolve(session, { isRetry: true });
		}
	}

	return { check, reload };
}

export function start(marker: symbol) {
	const controller = new AbortController();
	const { signal } = controller;

	const context = createSession(signal);
	const { session } = context;
	const { check, reload } = navigation(context);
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

	listenPresets(session, { signal, refresh: () => void load(session) });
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
