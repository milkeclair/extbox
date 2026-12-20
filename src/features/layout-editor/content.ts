import { openEditor } from "./editor/open";
import { canvas, type Layout } from "./layout/canvas";
import { lifetime } from "./lifetime";
import { presets } from "./preset/panel";
import { type Preset, store } from "./preset/store";

const id = "layout-editor";
const siteKey = `${id}:sites`;
const syncKey = `${id}:sync:${location.origin}`;

function start() {
	const view = canvas();
	const controller = new AbortController();
	const { signal } = controller;
	const state: {
		close?: ReturnType<typeof openEditor>;
		last?: HTMLElement;
		auto?: Preset;
		path: string;
		index: number;
		paused?: Layout;
		generation: number;
		timer?: number;
	} = { path: location.href, index: -1, generation: 0 };

	function reset() {
		state.generation++;
		state.close?.(true);
		state.auto = undefined;
		state.last = undefined;
		state.paused = undefined;
		state.index = -1;
		view.apply(new Map());
	}

	function resolve() {
		if (!state.auto || state.close || document.fullscreenElement) {
			return;
		}
		const layout = store.restore(state.auto);
		if (layout) {
			view.apply(layout);
		}
	}

	async function restore() {
		const generation = ++state.generation;
		const local = await browser.storage.local.get([
			syncKey,
			siteKey,
			"disabled",
		]);
		const settings = await browser.storage.sync.get(id);
		const sites = local[siteKey];
		if (
			!settings[id] ||
			local.disabled?.includes(id) ||
			!Array.isArray(sites) ||
			!sites.includes(`${location.protocol}//${location.hostname}/*`)
		) {
			return;
		}
		const list = await store.list(local[syncKey] === true);
		if (signal.aborted || generation !== state.generation || state.close) {
			return;
		}
		state.auto = store.applicable(list)[0];
		if (state.auto) {
			state.index = 0;
			resolve();
		}
	}

	// URL だけの遷移にも対応し、チャットの更新ごとに DOM を検索しない。
	function check() {
		if (state.path !== location.href) {
			state.path = location.href;
			reset();
			void restore();
		} else if (
			state.auto &&
			!state.close &&
			(!view.layout.size ||
				[...view.layout.keys()].some((el) => !el.isConnected))
		) {
			resolve();
		}
	}
	const interval = window.setInterval(check, 750);
	window.addEventListener(
		"resize",
		() => {
			clearTimeout(state.timer);
			state.timer = window.setTimeout(resolve, 180);
		},
		{ signal },
	);
	document.addEventListener(
		"fullscreenchange",
		() => {
			if (document.fullscreenElement) {
				state.close?.(false);
				state.paused = view.layout;
				view.apply(new Map());
			} else if (state.paused) {
				view.apply(state.paused);
				state.paused = undefined;
			}
		},
		{ signal },
	);

	async function action(name: string) {
		state.generation++;
		if (name === "reset") {
			reset();
			return;
		}
		if (document.fullscreenElement) {
			return;
		}
		if (name === "edit" && state.close) {
			state.close(false);
			return;
		}
		const local = await browser.storage.local.get(syncKey);
		const sync = local[syncKey] === true;
		const motion =
			(await browser.storage.sync.get(`${id}.motion`))[`${id}.motion`] !==
			false;
		if (signal.aborted) {
			return;
		}
		if (name === "edit") {
			if (state.close) {
				return;
			}
			const baseline = view.layout;
			state.close = openEditor(
				view,
				motion,
				(last) => {
					state.close = undefined;
					if (view.layout !== baseline) {
						state.auto = undefined;
					}
					if (last) {
						state.last = last;
					}
				},
				(ui, apply) =>
					void presets(ui, () => view.layout, apply, sync).catch(() =>
						ui.say("配置を読み込めません"),
					),
			);
		} else if (name === "next") {
			const list = store.applicable(await store.list(sync));
			if (!list.length) {
				return;
			}
			const index = (state.index + 1) % list.length;
			const layout = store.restore(list[index]);
			if (!layout || signal.aborted) {
				return;
			}
			state.close?.(false);
			state.index = index;
			state.auto = list[index];
			view.apply(layout, motion);
		} else if (name === "toggle" && state.last?.isConnected && !state.close) {
			const node = state.last;
			const previous = view.layout.get(node);
			view.apply(
				new Map(view.layout).set(node, {
					...previous,
					hidden: !previous?.hidden,
				}),
			);
		}
	}
	function stop() {
		controller.abort();
		clearInterval(interval);
		clearTimeout(state.timer);

		reset();
		Reflect.deleteProperty(globalThis, marker);
	}
	lifetime(action, stop, reset, signal);
	window.addEventListener(
		"pagehide",
		(event) => {
			if (!event.persisted) {
				stop();
			}
		},
		{ signal },
	);
	void restore();
}

const marker = Symbol.for("extbox.layout-editor");
if (!Object.hasOwn(globalThis, marker)) {
	Object.defineProperty(globalThis, marker, {
		value: true,
		configurable: true,
	});
	start();
}
