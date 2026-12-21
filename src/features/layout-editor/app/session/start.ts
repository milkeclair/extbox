import { keys } from "@core/settings/keys";
import type { openEditor } from "../editor/open";
import { canvas, type Layout } from "../features/arrangement/canvas";
import { readLayout } from "../features/presets/automatic/read";
import type { Preset } from "../features/presets/capture";
import { matchingPresets } from "../features/presets/manual/applicable";
import { listPresets } from "../features/presets/manual/list";
import { restorePreset } from "../features/presets/restore";
import { layoutKeys } from "../features/storageKeys";
import { action } from "./actions";
import { lifetime } from "./lifetime";
import { watch } from "./watch";

const intervalMs = 750;

const { id, sites: siteKey } = layoutKeys;
const syncKey = layoutKeys.sync(location.origin);

export interface Session {
	view: ReturnType<typeof canvas>;
	signal: AbortSignal;

	editor: {
		close?: ReturnType<typeof openEditor>;
		last?: HTMLElement;
		paused?: Layout;
	};
	presets: {
		auto?: Preset;

		index: number;
		generation: number;
	};
	navigation: { path: string; timer?: number };
}

function reset(session: Session) {
	const { view } = session;
	session.presets.generation++;
	session.editor.close?.(true);
	session.presets.auto = undefined;
	session.editor.last = undefined;
	session.editor.paused = undefined;
	session.presets.index = -1;
	view.apply(new Map());
}

function resolve(session: Session) {
	const { view } = session;

	if (
		!session.presets.auto ||
		session.editor.close ||
		document.fullscreenElement
	) {
		return;
	}

	const layout = restorePreset(session.presets.auto);

	if (layout) {
		view.apply(layout);
	}
}

async function restore(session: Session) {
	const { signal } = session;
	const generation = ++session.presets.generation;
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

	const saved = await readLayout();
	const list = await listPresets(local[syncKey] === true);

	if (
		signal.aborted ||
		generation !== session.presets.generation ||
		session.editor.close
	) {
		return;
	}

	session.presets.auto = saved ?? matchingPresets(list)[0];

	if (session.presets.auto) {
		session.presets.index = saved ? -1 : 0;
		resolve(session);
	}
}

// URL だけの遷移にも対応し、チャットの更新ごとに DOM を検索しない。
function check(session: Session) {
	const { view } = session;

	if (session.navigation.path !== location.href) {
		session.navigation.path = location.href;
		reset(session);
		void restore(session);
	} else if (
		session.presets.auto &&
		!session.editor.close &&
		(!view.layout.size || [...view.layout.keys()].some((el) => !el.isConnected))
	) {
		resolve(session);
	}
}

export function start(marker: symbol) {
	const controller = new AbortController();
	const { signal } = controller;
	const session: Session = {
		view: canvas(),
		signal,
		editor: {},
		navigation: { path: location.href },
		presets: { index: -1, generation: 0 },
	};
	const interval = window.setInterval(() => check(session), intervalMs);
	watch(session, resolve);
	const clear = () => reset(session);

	function stop() {
		controller.abort();
		clearInterval(interval);
		clearTimeout(session.navigation.timer);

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
