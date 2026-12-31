import type { WatchEditing } from "@contracts/updates";

export const watchEditing: WatchEditing = (signal) => {
	function pending(message: unknown) {
		if (message === "extbox:editing") {
			return Promise.resolve(true);
		}
	}

	browser.runtime.onMessage.addListener(pending);
	signal.addEventListener(
		"abort",
		() => browser.runtime.onMessage.removeListener(pending),
		{ once: true },
	);
};
