const intervalMs = 750;

interface Listeners {
	signal: AbortSignal;
	check: (reason?: "mutation") => void;
	fullscreen: () => void;
	resize: () => void;
	hide: (isPersisted: boolean) => void;
}
export function watch({ signal, check, fullscreen, resize, hide }: Listeners) {
	// pushState 自体は popstate を発火しない。描画前の DOM 更新を捉え、URL だけの変更は定期確認で拾う。
	const observer = new MutationObserver(() => check("mutation"));
	observer.observe(document, { childList: true, subtree: true });
	window.addEventListener("popstate", () => check(), { signal });
	window.addEventListener("hashchange", () => check(), { signal });
	const interval = window.setInterval(check, intervalMs);
	const pending: { frame?: number } = {};
	window.addEventListener(
		"resize",
		() => {
			if (!pending.frame) {
				pending.frame = requestAnimationFrame(() => {
					pending.frame = undefined;
					resize();
				});
			}
		},
		{ signal },
	);
	document.addEventListener("fullscreenchange", fullscreen, { signal });
	window.addEventListener("pagehide", (event) => hide(event.persisted), {
		signal,
	});
	window.addEventListener(
		"pageshow",
		(event) => {
			if (event.persisted) {
				check();
			}
		},
		{ signal },
	);
	signal.addEventListener("abort", () => {
		observer.disconnect();
		clearInterval(interval);

		if (pending.frame) {
			cancelAnimationFrame(pending.frame);
		}
	});
}
