import { cache } from "./cache";
import { collect } from "./collect";
import { network } from "./network";

const urls = ["https://*/*", "http://*/*"];

export function watch() {
	const results = cache();
	const ready = Promise.withResolvers<void>();
	const enabled = { current: false };

	function received(response: browser.webRequest._OnHeadersReceivedDetails) {
		if (response.tabId < 0 || response.incognito) {
			return;
		}

		const candidate = network(response);

		if (!candidate) {
			return;
		}

		const [item] = collect([candidate]);

		if (item) {
			void ready.promise.then(() => {
				if (enabled.current) {
					const { url, kind, bytes } = item;
					results.add(response.tabId, { url, kind, bytes });
				}
			});
		}
	}

	function loading({ tabId }: browser.webRequest._OnBeforeRequestDetails) {
		results.forget(tabId);
	}

	function subscribe() {
		const api = browser.webRequest;

		if (api && !api.onHeadersReceived.hasListener(received)) {
			api.onHeadersReceived.addListener(received, { urls }, [
				"responseHeaders",
			]);
			api.onBeforeRequest.addListener(loading, { urls, types: ["main_frame"] });
			browser.tabs.onRemoved.addListener(results.forget);
		}
	}

	subscribe();

	return (isActive: boolean) => {
		enabled.current = isActive;
		ready.resolve();

		if (isActive) {
			subscribe();

			return;
		}

		browser.webRequest?.onHeadersReceived.removeListener(received);
		browser.webRequest?.onBeforeRequest.removeListener(loading);
		browser.tabs.onRemoved.removeListener(results.forget);
		void results.clear();
	};
}
