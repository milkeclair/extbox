import { initialStyles } from "./initial";
import type { Preset } from "./snapshot/capture";

const loadingWindowMs = 3000;

function prepare(entries: Preset["entries"]) {
	try {
		return initialStyles(entries);
	} catch {
		// 先行スタイルを登録できない環境でも通常の復元は続ける。
		return;
	}
}

export function retryRestore(
	entries: Preset["entries"] | undefined,
	done: () => boolean,
) {
	if (!entries || done()) {
		return;
	}

	const release = prepare(entries);

	function stop() {
		observer.disconnect();
		window.clearTimeout(timeout);
		release?.(true);
	}

	const observer = new MutationObserver(() => {
		// 元の寸法で計測し、自由配置の移動量を二重に足さない。
		release?.();

		if (document.body && done()) {
			stop();
		}
	});
	const timeout = window.setTimeout(stop, loadingWindowMs);
	const dataKeys = entries.flatMap(({ selector }) =>
		Array.from(selector.matchAll(/\[(data-[a-z-]+)=/g), (match) => match[1]),
	);

	observer.observe(document, {
		childList: true,
		subtree: true,
		attributeFilter: [
			"id",
			"class",
			"role",
			"aria-label",
			"title",
			...new Set(dataKeys),
			"href",
		],
	});

	return stop;
}
