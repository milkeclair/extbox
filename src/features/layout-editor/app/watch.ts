const intervalMs = 750;
const restoreDelayMs = 180;

interface Listeners {
	signal: AbortSignal;
	check: () => void;
	fullscreen: () => void;
	resize: () => void;
	hide: (isPersisted: boolean) => void;
}
export function watch({ signal, check, fullscreen, resize, hide }: Listeners) {
	const interval = window.setInterval(check, intervalMs);
	const pending: { timer?: number } = {};
	window.addEventListener(
		"resize",
		() => {
			clearTimeout(pending.timer);
			pending.timer = window.setTimeout(resize, restoreDelayMs);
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
		clearInterval(interval);
		clearTimeout(pending.timer);
	});
}
