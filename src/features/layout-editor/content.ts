import { keys } from "@core/settings/keys";
import { action } from "./actions";
import type { openEditor } from "./editor/open";
import { layoutKeys } from "./keys";
import { canvas, type Layout } from "./layout/canvas";
import { lifetime } from "./lifetime";
import { automatic } from "./preset/automatic";
import { type Preset, store } from "./preset/store";

const restoreDelayMs = 180;
const intervalMs = 750;

const { id, sites: siteKey } = layoutKeys;
const syncKey = layoutKeys.sync(location.origin);

export interface Session {
	view: ReturnType<typeof canvas>;
	signal: AbortSignal;

	close?: ReturnType<typeof openEditor>;
	last?: HTMLElement;
	auto?: Preset;
	path: string;
	index: number;
	paused?: Layout;
	generation: number;
	timer?: number;
}

function reset(session: Session) {
	const { view } = session;
	session.generation++;
	session.close?.(true);
	session.auto = undefined;
	session.last = undefined;
	session.paused = undefined;
	session.index = -1;
	view.apply(new Map());
}

function resolve(session: Session) {
	const { view } = session;

	if (!session.auto || session.close || document.fullscreenElement) {
		return;
	}

	const layout = store.restore(session.auto);

	if (layout) {
		view.apply(layout);
	}
}

async function restore(session: Session) {
	const { signal } = session;
	const generation = ++session.generation;
	const local = await browser.storage.local.get([
		syncKey,
		siteKey,
		keys.disabled,
	]);
	const settings = await browser.storage.sync.get(id);
	const sites = local[siteKey];

	if (
		!settings[id] ||
		local[keys.disabled]?.includes(id) ||
		!Array.isArray(sites) ||
		!sites.includes(`${location.protocol}//${location.hostname}/*`)
	) {
		return;
	}

	const saved = await automatic.read();
	const list = await store.list(local[syncKey] === true);

	if (signal.aborted || generation !== session.generation || session.close) {
		return;
	}

	session.auto = saved ?? store.applicable(list)[0];

	if (session.auto) {
		session.index = saved ? -1 : 0;
		resolve(session);
	}
}

// URL だけの遷移にも対応し、チャットの更新ごとに DOM を検索しない。
function check(session: Session) {
	const { view } = session;

	if (session.path !== location.href) {
		session.path = location.href;
		reset(session);
		void restore(session);
	} else if (
		session.auto &&
		!session.close &&
		(!view.layout.size || [...view.layout.keys()].some((el) => !el.isConnected))
	) {
		resolve(session);
	}
}

function watch(session: Session) {
	const { signal, view } = session;

	window.addEventListener(
		"resize",
		() => {
			clearTimeout(session.timer);
			session.timer = window.setTimeout(() => {
				if (session.auto && !session.close) {
					resolve(session);
				} else if (view.layout.size) {
					view.apply(view.layout);
				}
			}, restoreDelayMs);
		},
		{ signal },
	);
	document.addEventListener(
		"fullscreenchange",
		() => {
			if (document.fullscreenElement) {
				session.close?.(false);
				session.paused = view.layout;
				view.apply(new Map());
			} else if (session.paused) {
				view.apply(session.paused);
				session.paused = undefined;
			}
		},
		{ signal },
	);
}

function start() {
	const controller = new AbortController();
	const { signal } = controller;
	const session: Session = {
		view: canvas(),
		signal,
		path: location.href,
		index: -1,
		generation: 0,
	};
	const interval = window.setInterval(() => check(session), intervalMs);
	watch(session);
	const clear = () => reset(session);

	function stop() {
		controller.abort();
		clearInterval(interval);
		clearTimeout(session.timer);

		clear();
		Reflect.deleteProperty(globalThis, marker);
	}
	lifetime({
		action: (name) => action({ session, name, syncKey, reset: clear }),
		stop,
		reset: clear,
		signal,
	});
	window.addEventListener(
		"pagehide",
		(event) => {
			if (!event.persisted) {
				stop();
			}
		},
		{ signal },
	);
	void restore(session);
}

const marker = Symbol.for("extbox.layout-editor");

if (!Object.hasOwn(globalThis, marker)) {
	Object.defineProperty(globalThis, marker, {
		value: true,
		configurable: true,
	});
	start();
}
