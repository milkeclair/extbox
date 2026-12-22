const loadingWindowMs = 3000;

export function retryRestore(done: () => boolean) {
	if (done()) {
		return;
	}

	// DOM に対象が揃った時点で反映し、次のフレームまで元の配置を残さない。
	const observer = new MutationObserver(() => {
		if (document.body && done()) {
			observer.disconnect();
			window.clearTimeout(timeout);
		}
	});
	const timeout = window.setTimeout(
		() => observer.disconnect(),
		loadingWindowMs,
	);
	observer.observe(document, { childList: true, subtree: true });
}
