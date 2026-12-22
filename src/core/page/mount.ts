import { featureKey } from "@core/settings/feature/key";
import type { Preferences } from "@core/settings/feature/values";
import { listenPageShortcut } from "@core/shortcut/page/listen";
import { addStyle } from "./addStyle";
import type { ContentDefinition } from "./define";
import { insert } from "./insert";
import { observe } from "./observe";

interface MountOptions {
	id: string;
	definition: ContentDefinition;
	defaults?: Preferences;
}

function cleanups(signal: AbortSignal, id: string) {
	const active = new Set<() => void>();

	// 個別に解除した操作を、機能の停止時にもう一度実行しない。
	function manage(cleanup: () => void) {
		const remove = () => {
			if (!active.delete(remove)) {
				return;
			}

			cleanup();
		};

		active.add(remove);

		if (signal.aborted) {
			remove();
		}

		return remove;
	}

	function clear() {
		for (const remove of active) {
			try {
				remove();
			} catch (error) {
				console.error(id, error);
			}
		}
	}

	return { manage, clear };
}

export function mount({ id, definition, defaults = {} }: MountOptions) {
	const controller = new AbortController();
	const { signal } = controller;
	const { manage, clear } = cleanups(signal, id);

	function stop() {
		if (signal.aborted) {
			return;
		}

		browser.storage.onChanged.removeListener(changed);
		controller.abort();

		clear();
	}

	// スクリプトの登録を解除しても、開いているページの DOM は残る。
	function changed(
		changes: Record<string, { newValue?: unknown }>,
		area: string,
	) {
		if (stopped(id, { area, changes })) {
			stop();
		}
	}

	try {
		if (definition.css) {
			manage(addStyle({ css: definition.css }));
		}

		const result = definition.setup?.({
			onShortcut: (options) =>
				manage(
					listenPageShortcut({
						key: featureKey(id, options.setting),
						options,
						fallback: defaults[options.setting],
					}),
				),
			insert: (options) => manage(insert(id, options)),
			observe: (options) => manage(observe(options)),
			addStyle: (options) => manage(addStyle(options)),
			signal,
		});

		if (result?.cleanup) {
			manage(result.cleanup);
		}

		browser.storage.onChanged.addListener(changed);

		return stop;
	} catch (error) {
		stop();
		throw error;
	}
}

function stopped(
	id: string,
	{
		area,
		changes,
	}: { area: string; changes: Record<string, { newValue?: unknown }> },
) {
	const disabled = changes.disabled?.newValue;

	return (
		(area === "local" && Array.isArray(disabled) && disabled.includes(id)) ||
		(area === "sync" && changes[id]?.newValue === false)
	);
}
