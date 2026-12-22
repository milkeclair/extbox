const loadingWindowMs = 3000;

// 初回描画中だけ、定期チェックを待たず対象が揃ったフレームで復元する。
export function retryRestore(done: () => boolean) {
	if (done()) {
		return;
	}

	const pending: { frame?: number } = {};
	const observer = new MutationObserver(() => {
		if (pending.frame === undefined) {
			pending.frame = requestAnimationFrame(check);
		}
	});
	const timeout = window.setTimeout(stop, loadingWindowMs);

	function stop() {
		observer.disconnect();
		window.clearTimeout(timeout);

		if (pending.frame !== undefined) {
			cancelAnimationFrame(pending.frame);
		}
	}

	function check() {
		pending.frame = undefined;

		if (done()) {
			stop();
		}
	}

	observer.observe(document, { childList: true, subtree: true });
}
